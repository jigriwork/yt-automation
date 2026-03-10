import { apiError, apiOk, safeParseJson } from "@/server/api/http";
import {
    triggerPublishRequestSchema,
    type TriggerPublishRequest,
} from "@/server/api/contracts/publish.contracts";
import { requireOwnerApi } from "@/server/auth/owner";
import { triggerPublishForPackage } from "@/server/services/publish-queue.service";

export async function POST(request: Request) {
    const owner = await requireOwnerApi();
    if (!owner.ok) return apiError(owner.message, { status: owner.status, code: "UNAUTHORIZED" });

    try {
        const body = triggerPublishRequestSchema.safeParse(await safeParseJson(request));
        if (!body.success) {
            return apiError("Invalid request body", {
                status: 400,
                code: "VALIDATION_ERROR",
                details: body.error.flatten(),
            });
        }

        const input: TriggerPublishRequest = body.data;
        const result = await triggerPublishForPackage(input);
        return apiOk({ result }, { status: 201 });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to trigger publish";
        return apiError(message, { status: 500, code: "PUBLISH_TRIGGER_FAILED" });
    }
}
