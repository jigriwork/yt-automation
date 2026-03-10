import { apiError, apiOk } from "@/server/api/http";
import { requireOwnerApi } from "@/server/auth/owner";
import { processNextPublishJob } from "@/server/services/publish-queue.service";

export async function POST() {
    const owner = await requireOwnerApi();
    if (!owner.ok) return apiError(owner.message, { status: owner.status, code: "UNAUTHORIZED" });

    try {
        return apiOk({ result: await processNextPublishJob() });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to process publish job";
        return apiError(message, { status: 500, code: "PUBLISH_PROCESS_FAILED" });
    }
}
