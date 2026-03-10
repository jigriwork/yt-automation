import type { Json } from "@/types/database";

export type TextGenerationProviderName = "mock" | "openai";
export type YoutubeProviderName = "mock" | "youtube_data_api";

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
    synthesize(script: string): Promise<{ audioUrl: string; raw: Json }>;
}

export interface ImageProvider {
    generateFrames(script: string): Promise<{ frameUrls: string[]; raw: Json }>;
}

export interface VideoProvider {
    compose(input: {
        script: string;
        audioUrl: string;
        frameUrls: string[];
    }): Promise<{ videoUrl: string; raw: Json }>;
}

export type YoutubeUploadInput = {
    packageId: string;
    channelId: string;
    title: string;
    description: string;
    tags: string[];
    videoUrl: string;
    scheduledFor: string;
    visibility?: "private" | "unlisted" | "public";
};

export type YoutubeUploadRequest = {
    endpoint: string;
    method: "POST";
    headers: Record<string, string>;
    body: Json;
};

export type YoutubeUploadResult = {
    providerName: YoutubeProviderName;
    success: boolean;
    uploadState: "uploaded" | "scheduled" | "stubbed" | "failed";
    providerVideoId: string | null;
    providerResponseId: string | null;
    scheduledFor: string;
    message: string;
    raw: Json;
};

export type YoutubeProviderStatus = {
    provider: YoutubeProviderName;
    healthy: boolean;
    mode: "mock" | "stub" | "live";
    message: string;
};

export interface YoutubeProvider {
    name: YoutubeProviderName;
    validateUploadInput(input: YoutubeUploadInput): YoutubeUploadInput;
    buildUploadRequest(input: YoutubeUploadInput): YoutubeUploadRequest;
    upload(input: YoutubeUploadInput): Promise<YoutubeUploadResult>;
    getStatus(): Promise<YoutubeProviderStatus>;
}
