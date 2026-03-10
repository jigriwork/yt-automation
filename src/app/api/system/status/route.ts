import { apiError, apiOk } from "@/server/api/http";
import { requireOwnerApi } from "@/server/auth/owner";
import { getActiveTextProvider, getGlobalPublishEnabled } from "@/server/services/system-settings.service";

export async function GET() {
    const owner = await requireOwnerApi();
    if (!owner.ok) return apiError(owner.message, { status: owner.status, code: "UNAUTHORIZED" });

    return apiOk({
        system: {
            globalPublishEnabled: await getGlobalPublishEnabled(),
            activeTextProvider: await getActiveTextProvider(),
            at: new Date().toISOString(),
        },
        services: {},
        workers: { active: 0, idle: 0, dead: 0 },
    });
}
