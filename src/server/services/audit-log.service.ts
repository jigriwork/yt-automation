import { supabaseAdmin } from "@/lib/supabase/admin";

export async function createAuditLog(input: {
    actorUserId?: string | null;
    action: string;
    targetTable: string;
    targetId?: string | null;
    context?: Record<string, unknown>;
}) {
    await supabaseAdmin.from("audit_logs").insert({
        actor_user_id: input.actorUserId ?? null,
        action: input.action,
        target_table: input.targetTable,
        target_id: input.targetId ?? null,
        context: input.context ?? null,
    });
}
