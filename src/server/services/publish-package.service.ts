import { supabaseAdmin } from "@/lib/supabase/admin";
import { buildArtifactPlan } from "@/server/services/artifact-storage.service";

function getIneligibilityReason(input: {
    topicStatus: string;
    scriptStatus: string;
    metadataStatus: string;
    scorePassed: boolean;
}) {
    if (input.topicStatus !== "generated") return "Topic generation incomplete";
    if (input.scriptStatus !== "approved") return "Script is not approved";
    if (!input.scorePassed) return "Quality score did not pass threshold";
    if (input.metadataStatus !== "generated") return "Metadata generation incomplete";
    return null;
}

export async function buildPublishReadyPackage(input: {
    channelId: string;
    topicJobId: string;
    scriptId: string;
    scriptScoreId: string;
    metadataJobId: string;
}) {
    const [{ data: channel }, { data: topic }, { data: script }, { data: score }, { data: metadata }] = await Promise.all([
        supabaseAdmin.from("channels").select("id, slug, name, niche, language").eq("id", input.channelId).single(),
        supabaseAdmin.from("topic_jobs").select("*").eq("id", input.topicJobId).single(),
        supabaseAdmin.from("scripts").select("*").eq("id", input.scriptId).single(),
        supabaseAdmin.from("script_scores").select("*").eq("id", input.scriptScoreId).single(),
        supabaseAdmin.from("metadata_jobs").select("*").eq("id", input.metadataJobId).single(),
    ]);

    if (!channel || !topic || !script || !score || !metadata) {
        throw new Error("Cannot build publish package: missing pipeline dependencies");
    }

    const ineligibilityReason = getIneligibilityReason({
        topicStatus: topic.status,
        scriptStatus: script.status,
        metadataStatus: metadata.status,
        scorePassed: Boolean(score.passed),
    });
    const publishEligible = !ineligibilityReason;

    const packagePayload = {
        channel: {
            id: channel.id,
            slug: channel.slug,
            name: channel.name,
            niche: channel.niche,
            language: channel.language,
        },
        topic: {
            id: topic.id,
            title: topic.topic_title,
            brief: topic.topic_brief,
            status: topic.status,
        },
        script: {
            id: script.id,
            text: script.script_text,
            status: script.status,
            language: script.language,
        },
        score: {
            id: score.id,
            scoreTotal: score.score_total,
            scoreHook: score.score_hook,
            scoreRetention: score.score_retention,
            scoreSafety: score.score_safety,
            scoreCta: score.score_cta,
            passed: score.passed,
            details: score.score_details,
        },
        metadata: {
            id: metadata.id,
            title: metadata.title,
            description: metadata.description,
            tags: metadata.tags,
            status: metadata.status,
        },
        publishEligibility: {
            eligible: publishEligible,
            reason: ineligibilityReason,
        },
        generatedAt: {
            topic: topic.created_at,
            script: script.created_at,
            score: score.created_at,
            metadata: metadata.created_at,
            packaged: new Date().toISOString(),
        },
    };

    const artifactPlan = buildArtifactPlan({
        channelSlug: channel.slug,
        packageId: script.id,
        topicId: topic.id,
        scriptId: script.id,
        metadataId: metadata.id,
    });

    const { data: packaged, error } = await supabaseAdmin
        .from("publish_packages")
        .upsert(
            {
                channel_id: input.channelId,
                topic_job_id: input.topicJobId,
                script_id: input.scriptId,
                script_score_id: input.scriptScoreId,
                metadata_job_id: input.metadataJobId,
                publish_eligible: publishEligible,
                ineligibility_reason: ineligibilityReason,
                package_payload: packagePayload,
                artifact_plan: artifactPlan,
                generated_topic_at: topic.created_at,
                generated_script_at: script.created_at,
                scored_at: score.created_at,
                generated_metadata_at: metadata.created_at,
            },
            { onConflict: "script_id" },
        )
        .select("*")
        .single();

    if (error) throw error;
    return packaged;
}
