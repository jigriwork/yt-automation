import { z } from "zod";

export const publishStatusSchema = z.enum(["queued", "processing", "published", "failed", "blocked", "dead_letter"]);

export const triggerPublishRequestSchema = z.object({
    publishPackageId: z.string().uuid(),
    scheduledFor: z.string().datetime().optional(),
});

export const publishQueueQuerySchema = z.object({
    status: publishStatusSchema.optional(),
    limit: z.coerce.number().int().min(1).max(200).optional(),
});

export const publishFailuresQuerySchema = z.object({
    includeBlocked: z
        .string()
        .optional()
        .transform((value) => value === "true"),
    limit: z.coerce.number().int().min(1).max(200).optional(),
});

export type TriggerPublishRequest = z.infer<typeof triggerPublishRequestSchema>;
export type PublishQueueQuery = z.infer<typeof publishQueueQuerySchema>;
export type PublishFailuresQuery = z.infer<typeof publishFailuresQuerySchema>;
