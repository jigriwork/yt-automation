import { supabaseAdmin } from "@/lib/supabase/admin";
import {
    mockImageProvider,
    mockTtsProvider,
    mockVideoProvider,
} from "@/server/integrations/adapters/mock.provider";
import { getYoutubeProvider } from "@/server/integrations/youtube.provider";
import type { Database } from "@/types/database";
import { createAuditLog } from "@/server/services/audit-log.service";
import { createExceptionLog } from "@/server/services/exception-log.service";
import { getGlobalPublishEnabled } from "@/server/services/system-settings.service";

const MAX_PUBLISH_RETRIES = 3;
type PublishStatus = Database["public"]["Tables"]["publish_jobs"]["Row"]["status"];

const TRANSITIONS: Record<PublishStatus, PublishStatus[]> = {
    queued: ["processing", "blocked", "failed"],
    processing: ["published", "queued", "failed", "blocked", "dead_letter"],
    published: [],
    failed: ["queued", "dead_letter"],
    blocked: ["queued", "dead_letter"],
    dead_letter: [],
};

function buildRetryDelayMinutes(retryCount: number) {
    return Math.min(60, 5 * 2 ** Math.max(0, retryCount - 1));
}

export async function enqueuePublishJob(input: {
    channelId: string;
    scriptId: string;
    metadataJobId: string;
    publishPackageId: string;
    scheduledFor?: string;
}) {
    const canPublishGlobally = await getGlobalPublishEnabled();

    const { data: channel } = await supabaseAdmin
        .from("channels")
        .select("auto_publish")
        .eq("id", input.channelId)
        .maybeSingle();

    const { data: channelSettings } = await supabaseAdmin
        .from("channel_settings")
        .select("posting_frequency_per_day")
        .eq("channel_id", input.channelId)
        .maybeSingle();

    const postingLimit = Number(channelSettings?.posting_frequency_per_day ?? 1);
    const now = new Date();
    const dayStartIso = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).toISOString();

    const { count: todaysScheduledCount } = await supabaseAdmin
        .from("publish_jobs")
        .select("id", { count: "exact", head: true })
        .eq("channel_id", input.channelId)
        .gte("scheduled_for", dayStartIso)
        .in("status", ["queued", "processing", "published"]);

    const canPublishByFrequency = (todaysScheduledCount ?? 0) < postingLimit;
    const canAutoPublish = channel?.auto_publish === true;

    const { data: existingJob } = await supabaseAdmin
        .from("publish_jobs")
        .select("id, status")
        .eq("publish_package_id", input.publishPackageId)
        .in("status", ["queued", "processing", "published"])
        .limit(1)
        .maybeSingle();

    if (existingJob) {
        throw new Error(`Publish package already enqueued (status=${existingJob.status})`);
    }

    const { data: publishPackage } = await supabaseAdmin
        .from("publish_packages")
        .select("id, publish_eligible, ineligibility_reason")
        .eq("id", input.publishPackageId)
        .single();

    if (!publishPackage?.publish_eligible) {
        const reason = publishPackage?.ineligibility_reason ?? "Publish package is not eligible";
        const { data, error } = await supabaseAdmin
            .from("publish_jobs")
            .insert({
                channel_id: input.channelId,
                script_id: input.scriptId,
                metadata_job_id: input.metadataJobId,
                publish_package_id: input.publishPackageId,
                status: "blocked",
                auto_approved: true,
                scheduled_for: input.scheduledFor ?? new Date().toISOString(),
                scheduled_publish_time: input.scheduledFor ?? new Date().toISOString(),
                error_reason: reason,
            })
            .select("*")
            .single();

        if (error) throw error;
        return data;
    }

    const shouldQueue = canPublishGlobally && canAutoPublish && canPublishByFrequency;
    const blockReason = !canPublishGlobally
        ? "Global kill switch active"
        : !canAutoPublish
            ? "Channel auto_publish is disabled"
            : !canPublishByFrequency
                ? "Posting frequency per day reached"
                : null;

    const { data, error } = await supabaseAdmin
        .from("publish_jobs")
        .insert({
            channel_id: input.channelId,
            script_id: input.scriptId,
            metadata_job_id: input.metadataJobId,
            publish_package_id: input.publishPackageId,
            status: shouldQueue ? "queued" : "blocked",
            auto_approved: true,
            scheduled_for: input.scheduledFor ?? new Date().toISOString(),
            scheduled_publish_time: input.scheduledFor ?? new Date().toISOString(),
            error_reason: blockReason,
        })
        .select("*")
        .single();

    if (error) throw error;
    return data;
}

async function transitionPublishJob(input: {
    jobId: string;
    from: PublishStatus[];
    to: PublishStatus;
    patch?: Database["public"]["Tables"]["publish_jobs"]["Update"];
}) {
    const isAllowed = input.from.every((status) => TRANSITIONS[status].includes(input.to));
    if (!isAllowed) {
        throw new Error(`Unsafe publish transition ${input.from.join(",")} -> ${input.to}`);
    }

    const { data, error } = await supabaseAdmin
        .from("publish_jobs")
        .update({
            ...(input.patch ?? {}),
            status: input.to,
        })
        .eq("id", input.jobId)
        .in("status", input.from)
        .select("*")
        .single();

    if (error) throw error;
    return data;
}

async function getPublishJobById(jobId: string) {
    const { data } = await supabaseAdmin
        .from("publish_jobs")
        .select("*")
        .eq("id", jobId)
        .single();
    return data;
}

export async function processNextPublishJob() {
    if (!(await getGlobalPublishEnabled())) {
        await createExceptionLog({
            scope: "publish_pipeline",
            message: "Skipped due to global kill switch",
            severity: "warning",
        });
        return null;
    }

    const { data: claimed, error: claimError } = await supabaseAdmin.rpc("claim_next_publish_job", {
        worker_id: "publish_worker",
    });
    if (claimError) throw claimError;

    const job = Array.isArray(claimed) ? claimed[0] : claimed;

    if (!job) return null;

    const { data: channel } = await supabaseAdmin
        .from("channels")
        .select("auto_publish")
        .eq("id", job.channel_id)
        .maybeSingle();

    if (channel?.auto_publish !== true) {
        await transitionPublishJob({
            jobId: job.id,
            from: ["processing"],
            to: "blocked",
            patch: {
                error_reason: "Channel auto_publish is disabled",
                upload_result: { blocked: true, reason: "Channel auto_publish is disabled" },
            },
        });
        return null;
    }

    const { data: script } = await supabaseAdmin
        .from("scripts")
        .select("*")
        .eq("id", job.script_id)
        .single();

    const { data: metadata } = await supabaseAdmin
        .from("metadata_jobs")
        .select("*")
        .eq("id", job.metadata_job_id)
        .single();

    const { data: publishPackage } = await supabaseAdmin
        .from("publish_packages")
        .select("*")
        .eq("id", job.publish_package_id)
        .single();

    if (!script || !metadata || !publishPackage) {
        await transitionPublishJob({
            jobId: job.id,
            from: ["processing"],
            to: "failed",
            patch: {
                error_reason: "Missing publish dependencies",
                upload_result: { success: false, reason: "Missing script, metadata, or package dependency" },
            },
        });
        return null;
    }

    if (!publishPackage.publish_eligible || script.status !== "approved" || metadata.status !== "generated") {
        await transitionPublishJob({
            jobId: job.id,
            from: ["processing"],
            to: "blocked",
            patch: {
                error_reason: publishPackage.ineligibility_reason ?? "Publish package blocked by eligibility checks",
                upload_result: { success: false, blocked: true, reason: "Eligibility validation failed" },
            },
        });
        return null;
    }

    try {
        const youtubeProvider = await getYoutubeProvider();
        const audio = await mockTtsProvider.synthesize(script.script_text);
        const frames = await mockImageProvider.generateFrames(script.script_text);
        const video = await mockVideoProvider.compose({
            script: script.script_text,
            audioUrl: audio.audioUrl,
            frameUrls: frames.frameUrls,
        });

        const upload = await youtubeProvider.upload({
            packageId: publishPackage.id,
            channelId: job.channel_id,
            title: metadata.title,
            description: metadata.description,
            tags: metadata.tags,
            videoUrl: video.videoUrl,
            scheduledFor: job.scheduled_for,
        });

        const nowIso = new Date().toISOString();

        if (!upload.success) {
            await transitionPublishJob({
                jobId: job.id,
                from: ["processing"],
                to: "failed",
                patch: {
                    provider_name: youtubeProvider.name,
                    provider_response_id: upload.providerResponseId,
                    error_reason: upload.message,
                    upload_result: {
                        upload,
                        video: video.raw,
                        audio: audio.raw,
                        frames: frames.raw,
                    },
                    last_retry_at: nowIso,
                },
            });
            return null;
        }

        await transitionPublishJob({
            jobId: job.id,
            from: ["processing"],
            to: "published",
            patch: {
                provider_name: youtubeProvider.name,
                provider_response_id: upload.providerResponseId,
                youtube_video_id: upload.providerVideoId,
                published_at: nowIso,
                scheduled_publish_time: upload.scheduledFor,
                upload_response: {
                    upload: upload.raw,
                    video: video.raw,
                    audio: audio.raw,
                    frames: frames.raw,
                },
                upload_result: upload,
                error_reason: null,
                retry_count: 0,
                next_retry_at: null,
                last_retry_at: null,
            },
        });

        await createAuditLog({
            action: "publish.job.published",
            targetTable: "publish_jobs",
            targetId: job.id,
            context: {
                provider: youtubeProvider.name,
                youtubeVideoId: upload.providerVideoId,
                packageId: publishPackage.id,
            },
        });

        return { ...job, status: "published", youtube_video_id: upload.providerVideoId };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown publish error";
        const nextRetryCount = Number(job.retry_count ?? 0) + 1;
        const exhausted = nextRetryCount >= MAX_PUBLISH_RETRIES;
        const nextRetryAt = exhausted
            ? null
            : new Date(Date.now() + buildRetryDelayMinutes(nextRetryCount) * 60_000).toISOString();

        await transitionPublishJob({
            jobId: job.id,
            from: ["processing"],
            to: exhausted ? "dead_letter" : "queued",
            patch: {
                retry_count: nextRetryCount,
                next_retry_at: nextRetryAt,
                last_retry_at: new Date().toISOString(),
                error_reason: exhausted ? `Retries exhausted: ${message}` : message,
            },
        });

        await createExceptionLog({
            scope: "publish_pipeline",
            message,
            severity: exhausted ? "critical" : "error",
            refTable: "publish_jobs",
            refId: job.id,
            payload: { retryCount: nextRetryCount, exhausted },
        });

        throw error;
    }
}

export async function triggerPublishForPackage(input: { publishPackageId: string; scheduledFor?: string }) {
    const { data: publishPackage } = await supabaseAdmin
        .from("publish_packages")
        .select("id, channel_id, script_id, metadata_job_id")
        .eq("id", input.publishPackageId)
        .single();

    if (!publishPackage) throw new Error("Publish package not found");

    const job = await enqueuePublishJob({
        channelId: publishPackage.channel_id,
        scriptId: publishPackage.script_id,
        metadataJobId: publishPackage.metadata_job_id,
        publishPackageId: publishPackage.id,
        scheduledFor: input.scheduledFor,
    });

    return { job };
}

export async function listPublishQueue(input?: { status?: PublishStatus; limit?: number }) {
    let query = supabaseAdmin
        .from("publish_jobs")
        .select("*, publish_packages(*)")
        .order("created_at", { ascending: false })
        .limit(input?.limit ?? 50);

    if (input?.status) query = query.eq("status", input.status);

    const { data, error } = await query;
    if (error) throw error;
    return data;
}

export async function getPublishJobDetails(jobId: string) {
    const { data, error } = await supabaseAdmin
        .from("publish_jobs")
        .select("*, publish_packages(*), channels(id, slug, name)")
        .eq("id", jobId)
        .single();
    if (error) throw error;
    return data;
}

export async function listPublishFailures(input?: { includeBlocked?: boolean; limit?: number }) {
    const statuses: PublishStatus[] = input?.includeBlocked ? ["failed", "dead_letter", "blocked"] : ["failed", "dead_letter"];
    const { data, error } = await supabaseAdmin
        .from("publish_jobs")
        .select("*")
        .in("status", statuses)
        .order("updated_at", { ascending: false })
        .limit(input?.limit ?? 50);

    if (error) throw error;
    return data;
}

export async function getPublishProviderStatus() {
    const provider = await getYoutubeProvider();
    return provider.getStatus();
}

export async function movePublishJobToDeadLetter(input: { jobId: string; reason: string }) {
    const job = await getPublishJobById(input.jobId);
    if (!job) throw new Error("Publish job not found");
    if (!["failed", "queued", "processing", "blocked"].includes(job.status)) {
        throw new Error(`Cannot dead-letter job from status ${job.status}`);
    }

    return transitionPublishJob({
        jobId: input.jobId,
        from: [job.status as PublishStatus],
        to: "dead_letter",
        patch: { error_reason: input.reason, next_retry_at: null },
    });
}
