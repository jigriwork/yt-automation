import { supabaseAdmin } from "@/lib/supabase/admin";
import { ScriptGenerationSchema } from "@/server/services/pipeline/content-generation.models";
import { generateStructuredOutput } from "@/server/services/pipeline/content-generation.service";

export async function generateScriptFromTopic(topicJobId: string) {
    const { data: topic } = await supabaseAdmin.from("topic_jobs").select("*").eq("id", topicJobId).single();
    if (!topic) throw new Error("Topic job not found");

    const { data: channel } = await supabaseAdmin.from("channels").select("*").eq("id", topic.channel_id).single();
    if (!channel) throw new Error("Channel not found");

    const { data: channelSettings } = await supabaseAdmin
        .from("channel_settings")
        .select("prompt_profile")
        .eq("channel_id", topic.channel_id)
        .maybeSingle();

    const generated = await generateStructuredOutput({
        task: "script_generation",
        schema: ScriptGenerationSchema,
        channel,
        promptProfile: channelSettings?.prompt_profile,
        vars: {
            topicTitle: topic.topic_title,
            topicBrief: topic.topic_brief,
        },
        scope: "script_pipeline.generation",
        refTable: "topic_jobs",
        refId: topic.id,
    });

    const { data, error } = await supabaseAdmin
        .from("scripts")
        .insert({
            topic_job_id: topic.id,
            channel_id: topic.channel_id,
            script_text: generated.output.fullScript,
            language: channel.language,
            status: "generated",
            source_provider: generated.providerName,
        })
        .select("*")
        .single();

    if (error) throw error;
    return data;
}
