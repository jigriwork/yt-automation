import { apiError, apiOk } from "@/server/api/http";
import { requireOwnerApi } from "@/server/auth/owner";
import { getPublishProviderStatus } from "@/server/services/publish-queue.service";
import { getActiveTextProvider, getGlobalPublishEnabled } from "@/server/services/system-settings.service";

export async function GET() {
    const owner = await requireOwnerApi();
    if (!owner.ok) return apiError(owner.message, { status: owner.status, code: "UNAUTHORIZED" });

    const providerStatus = await getPublishProviderStatus();

    return apiOk({
        system: {
            globalPublishEnabled: await getGlobalPublishEnabled(),
            activeTextProvider: await getActiveTextProvider(),
            activeYoutubeProvider: providerStatus.provider,
            at: new Date().toISOString(),
        },
        services: {
            youtube_provider: {
                status: providerStatus.healthy ? "operational" : "degraded",
                mode: providerStatus.mode,
                message: providerStatus.message,
            },
        },
        workers: { active: 0, idle: 0, dead: 0 },
    });
}
