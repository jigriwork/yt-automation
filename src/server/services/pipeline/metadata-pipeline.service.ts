import { supabaseAdmin } from "@/lib/supabase/admin";
import { MetadataGenerationSchema } from "@/server/services/pipeline/content-generation.models";
import { generateStructuredOutput } from "@/server/services/pipeline/content-generation.service";

export async function generateMetadata(scriptId: string) {
    const { data: script } = await supabaseAdmin.from("scripts").select("*").eq("id", scriptId).single();
    if (!script) throw new Error("Script not found");

    const { data: channel } = await supabaseAdmin.from("channels").select("*").eq("id", script.channel_id).single();
    if (!channel) throw new Error("Channel not found");

    const { data: channelSettings } = await supabaseAdmin
        .from("channel_settings")
        .select("prompt_profile")
        .eq("channel_id", script.channel_id)
        .maybeSingle();

    const meta = await generateStructuredOutput({
        task: "metadata_generation",
        schema: MetadataGenerationSchema,
        channel,
        promptProfile: channelSettings?.prompt_profile,
        vars: {
            scriptText: script.script_text,
        },
        scope: "metadata_pipeline.generation",
        refTable: "scripts",
        refId: script.id,
    });

    const { data, error } = await supabaseAdmin
        .from("metadata_jobs")
        .insert({
            script_id: script.id,
            channel_id: script.channel_id,
            title: meta.output.title,
            description: meta.output.description,
            tags: meta.output.tags,
            status: "generated",
            source_provider: meta.providerName,
        })
        .select("*")
        .single();

    if (error) throw error;
    return data;
}
