import { supabaseAdmin } from "@/lib/supabase/admin";

export async function listChannels() {
    const { data, error } = await supabaseAdmin
        .from("channels")
        .select("*")
        .order("created_at", { ascending: true });

    if (error) throw error;
    return data ?? [];
}
