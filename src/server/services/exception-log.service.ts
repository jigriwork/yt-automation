import { supabaseAdmin } from "@/lib/supabase/admin";

export async function createExceptionLog(input: {
    scope: string;
    message: string;
    severity?: "info" | "warning" | "error" | "critical";
    refTable?: string;
    refId?: string;
    payload?: Record<string, unknown>;
}) {
    await supabaseAdmin.from("exception_logs").insert({
        scope: input.scope,
        message: input.message,
        severity: input.severity ?? "error",
        ref_table: input.refTable ?? null,
        ref_id: input.refId ?? null,
        payload: input.payload ?? null,
    });
}
