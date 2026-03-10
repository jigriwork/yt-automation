import { apiError, apiOk } from "@/server/api/http";
import { requireOwnerApi } from "@/server/auth/owner";
import { listChannels } from "@/server/services/channels.service";

export async function GET() {
    const owner = await requireOwnerApi();
    if (!owner.ok) return apiError(owner.message, { status: owner.status, code: "UNAUTHORIZED" });

    try {
        return apiOk({ channels: await listChannels() });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to fetch channels";
        return apiError(message, { status: 500, code: "CHANNELS_FETCH_FAILED" });
    }
}
