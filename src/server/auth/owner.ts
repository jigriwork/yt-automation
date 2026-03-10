import { cache } from "react";
import { redirect } from "next/navigation";
import { serverEnv } from "@/lib/server-env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const getOwnerSession = cache(async () => {
    const supabase = await createSupabaseServerClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user?.email) return null;

    if (user.email.toLowerCase() !== serverEnv.APP_OWNER_EMAIL.toLowerCase()) {
        await supabase.auth.signOut();
        return null;
    }

    await supabaseAdmin.from("users").upsert(
        {
            auth_user_id: user.id,
            email: user.email,
            role: "owner",
            is_active: true,
        },
        { onConflict: "auth_user_id" },
    );

    return user;
});

export async function requireOwner() {
    const user = await getOwnerSession();
    if (!user) redirect("/auth/login");
    return user;
}

export async function requireOwnerApi() {
    const user = await getOwnerSession();
    if (!user) return { ok: false as const, status: 401, message: "Unauthorized" };
    return { ok: true as const, user };
}
