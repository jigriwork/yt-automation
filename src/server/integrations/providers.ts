import type { Json } from "@/types/database";

export type TextGenerationProviderName = "mock" | "openai";

export interface GenerateJsonInput {
    systemPrompt: string;
    userPrompt: string;
    schemaName: string;
    temperature?: number;
}

export interface LlmProvider {
    name: TextGenerationProviderName;
    generateJson<T>(input: GenerateJsonInput): Promise<{ output: T; raw: Json }>;
}

export interface TtsProvider {
    synthesize(script: string): Promise<{ audioUrl: string; raw: Record<string, unknown> }>;
}

export interface ImageProvider {
    generateFrames(script: string): Promise<{ frameUrls: string[]; raw: Record<string, unknown> }>;
}

export interface VideoProvider {
    compose(input: {
        script: string;
        audioUrl: string;
        frameUrls: string[];
    }): Promise<{ videoUrl: string; raw: Record<string, unknown> }>;
}

export interface YoutubeProvider {
    upload(input: {
        channelId: string;
        title: string;
        description: string;
        tags: string[];
        videoUrl: string;
        scheduledFor: string;
    }): Promise<{ videoId: string; raw: Record<string, unknown> }>;
}
