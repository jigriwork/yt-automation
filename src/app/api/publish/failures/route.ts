import { apiError, apiOk } from "@/server/api/http";
import { publishFailuresQuerySchema } from "@/server/api/contracts/publish.contracts";
import { requireOwnerApi } from "@/server/auth/owner";
import { listPublishFailures } from "@/server/services/publish-queue.service";

export async function GET(request: Request) {
    const owner = await requireOwnerApi();
    if (!owner.ok) return apiError(owner.message, { status: owner.status, code: "UNAUTHORIZED" });

    try {
        const url = new URL(request.url);
        const parsed = publishFailuresQuerySchema.safeParse({
            includeBlocked: url.searchParams.get("includeBlocked") ?? undefined,
            limit: url.searchParams.get("limit") ?? undefined,
        });
        if (!parsed.success) {
            return apiError("Invalid query params", {
                status: 400,
                code: "VALIDATION_ERROR",
                details: parsed.error.flatten(),
            });
        }

        const items = await listPublishFailures(parsed.data);
        return apiOk({ items, total: items?.length ?? 0 });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to fetch publish failures";
        return apiError(message, { status: 500, code: "PUBLISH_FAILURES_FETCH_FAILED" });
    }
}
