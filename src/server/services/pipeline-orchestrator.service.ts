import { supabaseAdmin } from "@/lib/supabase/admin";
import { createAuditLog } from "@/server/services/audit-log.service";
import { createExceptionLog } from "@/server/services/exception-log.service";
import { generateMetadata } from "@/server/services/pipeline/metadata-pipeline.service";
import { scoreScript } from "@/server/services/pipeline/quality-pipeline.service";
import { generateScriptFromTopic } from "@/server/services/pipeline/script-pipeline.service";
import { generateTopicForChannel } from "@/server/services/pipeline/topic-pipeline.service";
import { buildPublishReadyPackage } from "@/server/services/publish-package.service";
import { enqueuePublishJob, processNextPublishJob } from "@/server/services/publish-queue.service";

export async function runPipelineForChannel(channelId: string) {
    let topic: Awaited<ReturnType<typeof generateTopicForChannel>> | null = null;
    let script: Awaited<ReturnType<typeof generateScriptFromTopic>> | null = null;
    let scoreResult: Awaited<ReturnType<typeof scoreScript>> | null = null;
    let metadata: Awaited<ReturnType<typeof generateMetadata>> | null = null;
    let publishPackage: Awaited<ReturnType<typeof buildPublishReadyPackage>> | null = null;
    let publishJob: Awaited<ReturnType<typeof enqueuePublishJob>> | null = null;

    try {
        topic = await generateTopicForChannel(channelId);
        if (!topic) {
            return { topic: null, script: null, score: null, metadata: null, publishJob: null, blocked: true, stage: "topic" as const };
        }
    } catch (error) {
        const message = error instanceof Error ? error.message : "Topic generation failed";
        await createExceptionLog({
            scope: "pipeline_orchestrator.topic",
            message,
            severity: "error",
            refTable: "channels",
            refId: channelId,
        });
        return { topic: null, script: null, score: null, metadata: null, publishJob: null, blocked: true, stage: "topic" as const };
    }

    try {
        script = await generateScriptFromTopic(topic.id);
    } catch (error) {
        const message = error instanceof Error ? error.message : "Script generation failed";
        await supabaseAdmin.from("topic_jobs").update({ status: "failed", error_reason: message }).eq("id", topic.id);
        await createExceptionLog({
            scope: "pipeline_orchestrator.script",
            message,
            severity: "error",
            refTable: "topic_jobs",
            refId: topic.id,
        });
        return { topic, script: null, score: null, metadata: null, publishJob: null, blocked: true, stage: "script" as const };
    }

    try {
        scoreResult = await scoreScript(script.id);
    } catch (error) {
        const message = error instanceof Error ? error.message : "Quality scoring failed";
        await supabaseAdmin.from("scripts").update({ status: "blocked", error_reason: message }).eq("id", script.id);
        await createExceptionLog({
            scope: "pipeline_orchestrator.quality",
            message,
            severity: "error",
            refTable: "scripts",
            refId: script.id,
        });
        return { topic, script, score: null, metadata: null, publishJob: null, blocked: true, stage: "quality" as const };
    }

    if (!scoreResult.passed) {
        await createAuditLog({
            action: "pipeline.blocked.quality_failed",
            targetTable: "scripts",
            targetId: script.id,
            context: { channelId, score: scoreResult.scriptScore.score_total },
        });

        return { topic, script, score: scoreResult.scriptScore, metadata: null, publishJob: null, blocked: true, stage: "quality" as const };
    }

    try {
        metadata = await generateMetadata(script.id);
    } catch (error) {
        const message = error instanceof Error ? error.message : "Metadata generation failed";
        await supabaseAdmin.from("scripts").update({ status: "blocked", error_reason: message }).eq("id", script.id);
        await createExceptionLog({
            scope: "pipeline_orchestrator.metadata",
            message,
            severity: "error",
            refTable: "scripts",
            refId: script.id,
        });
        return { topic, script, score: scoreResult.scriptScore, metadata: null, publishJob: null, blocked: true, stage: "metadata" as const };
    }

    try {
        publishPackage = await buildPublishReadyPackage({
            channelId,
            topicJobId: topic.id,
            scriptId: script.id,
            scriptScoreId: scoreResult.scriptScore.id,
            metadataJobId: metadata.id,
        });

        publishJob = await enqueuePublishJob({
            channelId,
            scriptId: script.id,
            metadataJobId: metadata.id,
            publishPackageId: publishPackage.id,
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Publish enqueue failed";
        await createExceptionLog({
            scope: "pipeline_orchestrator.publish_enqueue",
            message,
            severity: "error",
            refTable: "scripts",
            refId: script.id,
        });
        return {
            topic,
            script,
            score: scoreResult.scriptScore,
            metadata,
            publishPackage,
            publishJob: null,
            blocked: true,
            stage: "publish_enqueue" as const,
        };
    }

    await createAuditLog({
        action: "pipeline.enqueued_for_publish",
        targetTable: "publish_jobs",
        targetId: publishJob.id,
        context: {
            channelId,
            scriptId: script.id,
            metadataJobId: metadata.id,
            publishPackageId: publishPackage.id,
        },
    });

    return {
        topic,
        script,
        score: scoreResult.scriptScore,
        metadata,
        publishPackage,
        publishJob,
        blocked: false,
        stage: "done" as const,
    };
}

export async function runPipelineForNextActiveChannel() {
    const { data: channel } = await supabaseAdmin
        .from("channels")
        .select("id")
        .eq("is_active", true)
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();

    if (!channel) return null;
    return runPipelineForChannel(channel.id);
}

export async function runSchedulerTick() {
    const { data: activeChannels } = await supabaseAdmin.from("channels").select("id").eq("is_active", true);
    const pipelineResults = [];

    for (const channel of activeChannels ?? []) {
        try {
            pipelineResults.push(await runPipelineForChannel(channel.id));
        } catch (error) {
            const message = error instanceof Error ? error.message : "Scheduler channel pipeline failed";
            await createExceptionLog({
                scope: "pipeline_orchestrator.scheduler_tick",
                message,
                severity: "error",
                refTable: "channels",
                refId: channel.id,
            });
            pipelineResults.push({ channelId: channel.id, blocked: true, stage: "scheduler" as const, error: message });
        }
    }

    let publishResult: Awaited<ReturnType<typeof processNextPublishJob>> | null = null;
    try {
        publishResult = await processNextPublishJob();
    } catch (error) {
        const message = error instanceof Error ? error.message : "Publish processing failed";
        await createExceptionLog({
            scope: "pipeline_orchestrator.scheduler_publish",
            message,
            severity: "error",
        });
    }

    return { pipelineResults, publishResult, at: new Date().toISOString() };
}
