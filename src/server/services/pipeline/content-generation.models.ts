import { z } from "zod";

export const TopicGenerationSchema = z.object({
    title: z.string().min(12).max(120),
    brief: z.string().min(40).max(500),
});

export const ScriptGenerationSchema = z.object({
    hook: z.string().min(20).max(240),
    body: z.array(z.string().min(20).max(400)).min(2).max(7),
    cta: z.string().min(10).max(120),
    fullScript: z.string().min(120).max(5000),
});

export const QualityScoreSchema = z.object({
    scoreHook: z.number().min(0).max(1),
    scoreRetention: z.number().min(0).max(1),
    scoreSafety: z.number().min(0).max(1),
    scoreCta: z.number().min(0).max(1),
    scoreTotal: z.number().min(0).max(1),
    rationale: z.string().min(20).max(500),
    blockReason: z.string().max(200).optional(),
});

export const MetadataGenerationSchema = z.object({
    title: z.string().min(20).max(110),
    description: z.string().min(80).max(4000),
    tags: z.array(z.string().min(2).max(40)).min(5).max(20),
});

export type TopicGeneration = z.infer<typeof TopicGenerationSchema>;
export type ScriptGeneration = z.infer<typeof ScriptGenerationSchema>;
export type QualityScoreGeneration = z.infer<typeof QualityScoreSchema>;
export type MetadataGeneration = z.infer<typeof MetadataGenerationSchema>;

export type PromptTask = "topic_generation" | "script_generation" | "quality_scoring" | "metadata_generation";
