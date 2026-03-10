import { supabaseAdmin } from "@/lib/supabase/admin";
import { QualityScoreSchema } from "@/server/services/pipeline/content-generation.models";
import { generateStructuredOutput } from "@/server/services/pipeline/content-generation.service";
import { getDefaultQualityThreshold } from "@/server/services/system-settings.service";

export async function scoreScript(scriptId: string) {
    const { data: script } = await supabaseAdmin.from("scripts").select("*").eq("id", scriptId).single();
    if (!script) throw new Error("Script not found");

    const { data: channel } = await supabaseAdmin.from("channels").select("*").eq("id", script.channel_id).single();
    if (!channel) throw new Error("Channel not found");

    const { data: channelSettings } = await supabaseAdmin
        .from("channel_settings")
        .select("quality_threshold, prompt_profile")
        .eq("channel_id", script.channel_id)
        .maybeSingle();

    const threshold = Number(channelSettings?.quality_threshold ?? (await getDefaultQualityThreshold()));

    const generated = await generateStructuredOutput({
        task: "quality_scoring",
        schema: QualityScoreSchema,
        channel,
        promptProfile: channelSettings?.prompt_profile,
        vars: {
            threshold,
            scriptText: script.script_text,
        },
        scope: "quality_pipeline.scoring",
        refTable: "scripts",
        refId: script.id,
    });

    const scoreTotal = Math.max(
        0,
        Math.min(
            1,
            (generated.output.scoreHook + generated.output.scoreRetention + generated.output.scoreSafety + generated.output.scoreCta) / 4,
        ),
    );
    const passed = scoreTotal >= threshold;
    const blockReason = generated.output.blockReason ?? "Quality threshold not met";

    const { data, error } = await supabaseAdmin
        .from("script_scores")
        .insert({
            script_id: script.id,
            score_total: scoreTotal,
            score_hook: generated.output.scoreHook,
            score_retention: generated.output.scoreRetention,
            score_safety: generated.output.scoreSafety,
            score_cta: generated.output.scoreCta,
            passed,
            score_details: {
                threshold,
                rationale: generated.output.rationale,
                scoreTotalModel: generated.output.scoreTotal,
                source_provider: generated.providerName,
                provider_response: generated.providerRaw,
            },
        })
        .select("*")
        .single();

    if (error) throw error;

    await supabaseAdmin
        .from("scripts")
        .update({ status: passed ? "approved" : "blocked", error_reason: passed ? null : blockReason })
        .eq("id", script.id);

    return { scriptScore: data, passed };
}
