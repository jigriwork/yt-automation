import { z } from "zod";

const serverEnvSchema = z.object({
    NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
    SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
    APP_OWNER_EMAIL: z.string().email(),
    CRON_SECRET: z.string().min(16),
    DEFAULT_QUALITY_THRESHOLD: z.coerce.number().min(0).max(1).default(0.75),
    ACTIVE_TEXT_PROVIDER: z.enum(["mock", "openai"]).default("mock"),
    OPENAI_API_KEY: z.string().min(1).optional(),
    OPENAI_BASE_URL: z.string().url().default("https://api.openai.com/v1"),
    OPENAI_TEXT_MODEL: z.string().min(1).default("gpt-4o-mini"),
});

export const serverEnv = serverEnvSchema.parse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    APP_OWNER_EMAIL: process.env.APP_OWNER_EMAIL,
    CRON_SECRET: process.env.CRON_SECRET,
    DEFAULT_QUALITY_THRESHOLD: process.env.DEFAULT_QUALITY_THRESHOLD,
    ACTIVE_TEXT_PROVIDER: process.env.ACTIVE_TEXT_PROVIDER,
    OPENAI_API_KEY: process.env.OPENAI_API_KEY,
    OPENAI_BASE_URL: process.env.OPENAI_BASE_URL,
    OPENAI_TEXT_MODEL: process.env.OPENAI_TEXT_MODEL,
});
