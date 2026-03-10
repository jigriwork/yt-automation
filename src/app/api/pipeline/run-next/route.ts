import { z } from "zod";
import { apiError, apiOk, safeParseJson } from "@/server/api/http";
import { requireOwnerApi } from "@/server/auth/owner";
import { runPipelineForChannel, runPipelineForNextActiveChannel } from "@/server/services/pipeline-orchestrator.service";

const runNextSchema = z.object({
    channelId: z.string().uuid().optional(),
});

export async function POST(request: Request) {
    const owner = await requireOwnerApi();
    if (!owner.ok) return apiError(owner.message, { status: owner.status, code: "UNAUTHORIZED" });

    try {
        const parsed = runNextSchema.safeParse(await safeParseJson(request));
        if (!parsed.success) {
            return apiError("Invalid request body", {
                status: 400,
                code: "VALIDATION_ERROR",
                details: parsed.error.flatten(),
            });
        }

        const result = parsed.data.channelId
            ? await runPipelineForChannel(parsed.data.channelId)
            : await runPipelineForNextActiveChannel();

        return apiOk({ result });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to run pipeline";
        return apiError(message, { status: 500, code: "PIPELINE_RUN_FAILED" });
    }
}
