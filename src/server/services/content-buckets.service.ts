import { supabaseAdmin } from "@/lib/supabase/admin";

export async function listContentBuckets(channelId: string) {
    const { data, error } = await supabaseAdmin
        .from("content_buckets")
        .select("*")
        .eq("channel_id", channelId)
        .eq("is_active", true)
        .order("priority", { ascending: false });

    if (error) throw error;
    return data ?? [];
}
