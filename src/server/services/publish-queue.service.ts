import { supabaseAdmin } from "@/lib/supabase/admin";
import {
    mockImageProvider,
    mockTtsProvider,
    mockVideoProvider,
    mockYoutubeProvider,
} from "@/server/integrations/adapters/mock.provider";
import { createExceptionLog } from "@/server/services/exception-log.service";
import { getGlobalPublishEnabled } from "@/server/services/system-settings.service";

const MAX_PUBLISH_RETRIES = 3;

function buildRetryDelayMinutes(retryCount: number) {
    return Math.min(60, 5 * 2 ** Math.max(0, retryCount - 1));
}

export async function enqueuePublishJob(input: {
    channelId: string;
    scriptId: string;
    metadataJobId: string;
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
            status: shouldQueue ? "queued" : "blocked",
            auto_approved: true,
            scheduled_for: input.scheduledFor ?? new Date().toISOString(),
            error_reason: blockReason,
        })
        .select("*")
        .single();

    if (error) throw error;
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
        await supabaseAdmin
            .from("publish_jobs")
            .update({ status: "blocked", error_reason: "Channel auto_publish is disabled" })
            .eq("id", job.id);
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

    if (!script || !metadata) {
        await supabaseAdmin
            .from("publish_jobs")
            .update({ status: "failed", error_reason: "Missing script or metadata dependency" })
            .eq("id", job.id);
        return null;
    }

    try {
        const audio = await mockTtsProvider.synthesize(script.script_text);
        const frames = await mockImageProvider.generateFrames(script.script_text);
        const video = await mockVideoProvider.compose({
            script: script.script_text,
            audioUrl: audio.audioUrl,
            frameUrls: frames.frameUrls,
        });

        const upload = await mockYoutubeProvider.upload({
            channelId: job.channel_id,
            title: metadata.title,
            description: metadata.description,
            tags: metadata.tags,
            videoUrl: video.videoUrl,
            scheduledFor: job.scheduled_for,
        });

        await supabaseAdmin
            .from("publish_jobs")
            .update({
                status: "published",
                youtube_video_id: upload.videoId,
                published_at: new Date().toISOString(),
                upload_response: {
                    upload: upload.raw,
                    video: video.raw,
                    audio: audio.raw,
                    frames: frames.raw,
                },
            })
            .eq("id", job.id);

        return { ...job, status: "published", youtube_video_id: upload.videoId };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown publish error";
        const nextRetryCount = Number(job.retry_count ?? 0) + 1;
        const exhausted = nextRetryCount >= MAX_PUBLISH_RETRIES;
        const nextRetryAt = exhausted
            ? null
            : new Date(Date.now() + buildRetryDelayMinutes(nextRetryCount) * 60_000).toISOString();

        await supabaseAdmin
            .from("publish_jobs")
            .update({
                status: exhausted ? "dead_letter" : "queued",
                retry_count: nextRetryCount,
                next_retry_at: nextRetryAt,
                error_reason: exhausted ? `Retries exhausted: ${message}` : message,
            })
            .eq("id", job.id);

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
