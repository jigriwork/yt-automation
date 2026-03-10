import { supabaseAdmin } from "@/lib/supabase/admin";
import { createExceptionLog } from "@/server/services/exception-log.service";
import { TopicGenerationSchema } from "@/server/services/pipeline/content-generation.models";
import { generateStructuredOutput } from "@/server/services/pipeline/content-generation.service";

export async function generateTopicForChannel(channelId: string) {
    const { data: channel } = await supabaseAdmin.from("channels").select("*").eq("id", channelId).single();

    const { data: channelSettings } = await supabaseAdmin
        .from("channel_settings")
        .select("prompt_profile")
        .eq("channel_id", channelId)
        .maybeSingle();

    const { data: bucket } = await supabaseAdmin
        .from("content_buckets")
        .select("*")
        .eq("channel_id", channelId)
        .eq("is_active", true)
        .order("priority", { ascending: false })
        .limit(1)
        .single();

    if (!channel || !bucket) {
        await createExceptionLog({
            scope: "topic_pipeline",
            message: "Missing channel or active content bucket",
            severity: "warning",
            refTable: "channels",
            refId: channelId,
        });
        return null;
    }

    const generated = await generateStructuredOutput({
        task: "topic_generation",
        schema: TopicGenerationSchema,
        channel,
        promptProfile: channelSettings?.prompt_profile,
        vars: {
            bucketName: bucket.name,
        },
        scope: "topic_pipeline.generation",
        refTable: "channels",
        refId: channel.id,
    });

    const { data, error } = await supabaseAdmin
        .from("topic_jobs")
        .insert({
            channel_id: channelId,
            content_bucket_id: bucket.id,
            topic_title: generated.output.title,
            topic_brief: generated.output.brief,
            status: "generated",
            source_provider: generated.providerName,
            provider_response: generated.providerRaw,
        })
        .select("*")
        .single();

    if (error) throw error;
    return data;
}
