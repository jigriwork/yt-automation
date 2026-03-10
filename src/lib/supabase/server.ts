import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { serverEnv } from "@/lib/server-env";
import type { Database } from "@/types/database";

export async function createSupabaseServerClient() {
    const cookieStore = await cookies();

    return createServerClient<Database>(
        serverEnv.NEXT_PUBLIC_SUPABASE_URL,
        serverEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        {
            cookies: {
                getAll() {
                    return cookieStore.getAll();
                },
                setAll(cookiesToSet) {
                    cookiesToSet.forEach(({ name, value, options }) => {
                        try {
                            cookieStore.set(name, value, options);
                        } catch {
                            // In Server Components, cookies are read-only.
                            // Session refresh cookie writes must happen in middleware/route handlers.
                        }
                    });
                },
            },
        },
    );
}
