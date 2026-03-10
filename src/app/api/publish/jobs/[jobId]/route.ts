import { apiError, apiOk } from "@/server/api/http";
import { requireOwnerApi } from "@/server/auth/owner";
import { getPublishJobDetails } from "@/server/services/publish-queue.service";

export async function GET(_: Request, context: { params: Promise<{ jobId: string }> }) {
    const owner = await requireOwnerApi();
    if (!owner.ok) return apiError(owner.message, { status: owner.status, code: "UNAUTHORIZED" });

    try {
        const { jobId } = await context.params;
        if (!jobId) return apiError("jobId is required", { status: 400, code: "VALIDATION_ERROR" });

        const item = await getPublishJobDetails(jobId);
        return apiOk({ item });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to fetch publish job details";
        return apiError(message, { status: 500, code: "PUBLISH_JOB_FETCH_FAILED" });
    }
}
