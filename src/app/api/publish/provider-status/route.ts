import { apiError, apiOk } from "@/server/api/http";
import { requireOwnerApi } from "@/server/auth/owner";
import { getPublishProviderStatus } from "@/server/services/publish-queue.service";

export async function GET() {
    const owner = await requireOwnerApi();
    if (!owner.ok) return apiError(owner.message, { status: owner.status, code: "UNAUTHORIZED" });

    try {
        return apiOk({ provider: await getPublishProviderStatus() });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to fetch publish provider status";
        return apiError(message, { status: 500, code: "PUBLISH_PROVIDER_STATUS_FAILED" });
    }
}
