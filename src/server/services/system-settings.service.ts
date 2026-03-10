import { serverEnv } from "@/lib/server-env";
import { supabaseAdmin } from "@/lib/supabase/admin";

const KEYS = {
    GLOBAL_PUBLISH_ENABLED: "global_publish_enabled",
    DEFAULT_QUALITY_THRESHOLD: "default_quality_threshold",
    ACTIVE_TEXT_PROVIDER: "active_text_provider",
    ACTIVE_YOUTUBE_PROVIDER: "active_youtube_provider",
} as const;

const PROVIDERS = ["mock", "openai"] as const;
type ActiveProvider = (typeof PROVIDERS)[number];
const YOUTUBE_PROVIDERS = ["mock", "youtube_data_api"] as const;
type ActiveYoutubeProvider = (typeof YOUTUBE_PROVIDERS)[number];
const PROMPT_PROFILES = ["islamic_stories_lessons", "curiosity_mystery_facts"] as const;
type PromptProfile = (typeof PROMPT_PROFILES)[number];

export async function ensureSystemSettings() {
    const defaults = [
        { key: KEYS.GLOBAL_PUBLISH_ENABLED, value_json: false },
        { key: KEYS.DEFAULT_QUALITY_THRESHOLD, value_json: serverEnv.DEFAULT_QUALITY_THRESHOLD },
        { key: KEYS.ACTIVE_TEXT_PROVIDER, value_json: serverEnv.ACTIVE_TEXT_PROVIDER },
        { key: KEYS.ACTIVE_YOUTUBE_PROVIDER, value_json: serverEnv.ACTIVE_YOUTUBE_PROVIDER },
    ] as const;

    const { data: existing } = await supabaseAdmin.from("system_settings").select("key").in("key", defaults.map((d) => d.key));
    const existingKeys = new Set((existing ?? []).map((row) => row.key));

    const missing = defaults.filter((d) => !existingKeys.has(d.key));
    if (missing.length === 0) return;

    const { error } = await supabaseAdmin.from("system_settings").insert(missing);
    if (error) throw error;
}

export async function getGlobalPublishEnabled() {
    await ensureSystemSettings();
    const { data } = await supabaseAdmin
        .from("system_settings")
        .select("value_json")
        .eq("key", KEYS.GLOBAL_PUBLISH_ENABLED)
        .single();

    return data?.value_json === true;
}

export async function getDefaultQualityThreshold() {
    await ensureSystemSettings();
    const { data } = await supabaseAdmin
        .from("system_settings")
        .select("value_json")
        .eq("key", KEYS.DEFAULT_QUALITY_THRESHOLD)
        .single();

    const numeric = Number(data?.value_json);
    return Number.isFinite(numeric) ? numeric : serverEnv.DEFAULT_QUALITY_THRESHOLD;
}

export async function getActiveTextProvider(): Promise<ActiveProvider> {
    await ensureSystemSettings();
    const { data } = await supabaseAdmin
        .from("system_settings")
        .select("value_json")
        .eq("key", KEYS.ACTIVE_TEXT_PROVIDER)
        .single();

    const configured = typeof data?.value_json === "string" ? data.value_json : "";
    return PROVIDERS.includes(configured as ActiveProvider)
        ? (configured as ActiveProvider)
        : serverEnv.ACTIVE_TEXT_PROVIDER;
}

export async function setActiveTextProvider(provider: ActiveProvider) {
    const { error } = await supabaseAdmin
        .from("system_settings")
        .upsert({ key: KEYS.ACTIVE_TEXT_PROVIDER, value_json: provider }, { onConflict: "key" });
    if (error) throw error;
}

export async function getActiveYoutubeProvider(): Promise<ActiveYoutubeProvider> {
    await ensureSystemSettings();
    const { data } = await supabaseAdmin
        .from("system_settings")
        .select("value_json")
        .eq("key", KEYS.ACTIVE_YOUTUBE_PROVIDER)
        .single();

    const configured = typeof data?.value_json === "string" ? data.value_json : "";
    return YOUTUBE_PROVIDERS.includes(configured as ActiveYoutubeProvider)
        ? (configured as ActiveYoutubeProvider)
        : serverEnv.ACTIVE_YOUTUBE_PROVIDER;
}

export async function setActiveYoutubeProvider(provider: ActiveYoutubeProvider) {
    const { error } = await supabaseAdmin
        .from("system_settings")
        .upsert({ key: KEYS.ACTIVE_YOUTUBE_PROVIDER, value_json: provider }, { onConflict: "key" });
    if (error) throw error;
}

export async function setGlobalPublishEnabled(value: boolean) {
    const { error } = await supabaseAdmin
        .from("system_settings")
        .upsert({ key: KEYS.GLOBAL_PUBLISH_ENABLED, value_json: value }, { onConflict: "key" });
    if (error) throw error;
}

export async function setDefaultQualityThreshold(value: number) {
    const bounded = Math.min(1, Math.max(0, value));
    const { error } = await supabaseAdmin
        .from("system_settings")
        .upsert({ key: KEYS.DEFAULT_QUALITY_THRESHOLD, value_json: bounded }, { onConflict: "key" });
    if (error) throw error;
}

export async function listChannelPromptProfiles() {
    const [{ data: channels, error: channelError }, { data: channelSettings, error: settingsError }] = await Promise.all([
        supabaseAdmin.from("channels").select("id, slug, name").order("created_at", { ascending: true }),
        supabaseAdmin.from("channel_settings").select("channel_id, prompt_profile"),
    ]);
    if (channelError) throw channelError;
    if (settingsError) throw settingsError;

    const profileMap = new Map((channelSettings ?? []).map((row) => [row.channel_id, row.prompt_profile]));

    return (channels ?? []).map((row) => ({
        channelId: row.id,
        slug: row.slug,
        name: row.name,
        promptProfile: profileMap.get(row.id) ?? null,
    }));
}

export async function getSystemProviderSettings() {
    const [activeTextProvider, activeYoutubeProvider] = await Promise.all([
        getActiveTextProvider(),
        getActiveYoutubeProvider(),
    ]);

    return { activeTextProvider, activeYoutubeProvider };
}

export async function setChannelPromptProfile(channelId: string, promptProfile: string | null) {
    const normalized = (promptProfile ?? "").trim();
    const value = PROMPT_PROFILES.includes(normalized as PromptProfile) ? normalized : null;
    const { error } = await supabaseAdmin
        .from("channel_settings")
        .update({ prompt_profile: value })
        .eq("channel_id", channelId);

    if (error) throw error;
}
