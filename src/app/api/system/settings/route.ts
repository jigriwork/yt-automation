import { z } from "zod";
import { apiError, apiOk, safeParseJson } from "@/server/api/http";
import { requireOwnerApi } from "@/server/auth/owner";
import {
    getActiveTextProvider,
    getActiveYoutubeProvider,
    getDefaultQualityThreshold,
    getGlobalPublishEnabled,
    listChannelPromptProfiles,
    setActiveTextProvider,
    setActiveYoutubeProvider,
    setChannelPromptProfile,
    setDefaultQualityThreshold,
    setGlobalPublishEnabled,
} from "@/server/services/system-settings.service";

const patchSchema = z.object({
    globalPublishEnabled: z.boolean().optional(),
    defaultQualityThreshold: z.number().min(0).max(1).optional(),
    activeTextProvider: z.enum(["mock", "openai"]).optional(),
    activeYoutubeProvider: z.enum(["mock", "youtube_data_api"]).optional(),
    channelPromptProfiles: z
        .array(
            z.object({
                channelId: z.string().uuid(),
                promptProfile: z.enum(["islamic_stories_lessons", "curiosity_mystery_facts"]).nullable(),
            }),
        )
        .optional(),
});

async function loadSettingsPayload() {
    const [globalPublishEnabled, defaultQualityThreshold, activeTextProvider, activeYoutubeProvider, channelPromptProfiles] = await Promise.all([
        getGlobalPublishEnabled(),
        getDefaultQualityThreshold(),
        getActiveTextProvider(),
        getActiveYoutubeProvider(),
        listChannelPromptProfiles(),
    ]);

    return {
        globalPublishEnabled,
        defaultQualityThreshold,
        activeTextProvider,
        activeYoutubeProvider,
        channelPromptProfiles,
    };
}

export async function GET() {
    const owner = await requireOwnerApi();
    if (!owner.ok) return apiError(owner.message, { status: owner.status, code: "UNAUTHORIZED" });

    try {
        return apiOk({ settings: await loadSettingsPayload() });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to load system settings";
        return apiError(message, { status: 500, code: "SYSTEM_SETTINGS_FETCH_FAILED" });
    }
}

export async function PATCH(request: Request) {
    const owner = await requireOwnerApi();
    if (!owner.ok) return apiError(owner.message, { status: owner.status, code: "UNAUTHORIZED" });

    try {
        const parsed = patchSchema.safeParse(await safeParseJson(request));
        if (!parsed.success) {
            return apiError("Invalid request body", {
                status: 400,
                code: "VALIDATION_ERROR",
                details: parsed.error.flatten(),
            });
        }

        const payload = parsed.data;

        if (typeof payload.globalPublishEnabled === "boolean") {
            await setGlobalPublishEnabled(payload.globalPublishEnabled);
        }
        if (typeof payload.defaultQualityThreshold === "number") {
            await setDefaultQualityThreshold(payload.defaultQualityThreshold);
        }
        if (payload.activeTextProvider) {
            await setActiveTextProvider(payload.activeTextProvider);
        }
        if (payload.activeYoutubeProvider) {
            await setActiveYoutubeProvider(payload.activeYoutubeProvider);
        }
        if (payload.channelPromptProfiles) {
            for (const item of payload.channelPromptProfiles) {
                await setChannelPromptProfile(item.channelId, item.promptProfile);
            }
        }

        return apiOk({ settings: await loadSettingsPayload() });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to update system settings";
        return apiError(message, { status: 500, code: "SYSTEM_SETTINGS_UPDATE_FAILED" });
    }
}
