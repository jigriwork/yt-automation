import { apiError, apiOk } from "@/server/api/http";
import { serverEnv } from "@/lib/server-env";
import { runSchedulerTick } from "@/server/services/pipeline-orchestrator.service";

export async function POST(request: Request) {
    if (request.headers.get("x-cron-secret") !== serverEnv.CRON_SECRET) {
        return apiError("Unauthorized", { status: 401, code: "UNAUTHORIZED" });
    }

    try {
        return apiOk({ result: await runSchedulerTick() });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Cron tick failed";
        return apiError(message, { status: 500, code: "CRON_TICK_FAILED" });
    }
}
