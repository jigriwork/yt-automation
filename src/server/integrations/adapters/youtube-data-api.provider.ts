import { serverEnv } from "@/lib/server-env";
import type {
    YoutubeProvider,
    YoutubeUploadInput,
    YoutubeUploadRequest,
    YoutubeUploadResult,
} from "@/server/integrations/providers";

function assertIsoDate(value: string, field: string) {
    const parsed = Date.parse(value);
    if (Number.isNaN(parsed)) throw new Error(`${field} must be a valid ISO datetime`);
}

export const youtubeDataApiProvider: YoutubeProvider = {
    name: "youtube_data_api",
    validateUploadInput(input: YoutubeUploadInput) {
        if (!input.packageId) throw new Error("packageId is required");
        if (!input.channelId) throw new Error("channelId is required");
        if (!input.title.trim()) throw new Error("title is required");
        if (!input.description.trim()) throw new Error("description is required");
        if (!input.videoUrl.trim()) throw new Error("videoUrl is required");
        assertIsoDate(input.scheduledFor, "scheduledFor");

        return {
            ...input,
            title: input.title.trim(),
            description: input.description.trim(),
            tags: input.tags.map((tag) => tag.trim()).filter(Boolean).slice(0, 25),
            visibility: input.visibility ?? serverEnv.YOUTUBE_UPLOAD_DEFAULT_VISIBILITY,
        };
    },
    buildUploadRequest(input: YoutubeUploadInput): YoutubeUploadRequest {
        const payload = this.validateUploadInput(input);

        return {
            endpoint: "https://www.googleapis.com/upload/youtube/v3/videos?part=snippet,status",
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: {
                snippet: {
                    title: payload.title,
                    description: payload.description,
                    tags: payload.tags,
                    categoryId: "22",
                },
                status: {
                    privacyStatus: payload.visibility,
                    publishAt: payload.scheduledFor,
                    selfDeclaredMadeForKids: false,
                },
                mediaSource: {
                    type: "remote_url_stub",
                    url: payload.videoUrl,
                },
            },
        };
    },
    async upload(input: YoutubeUploadInput): Promise<YoutubeUploadResult> {
        const request = this.buildUploadRequest(input);
        const authConfigured = Boolean(
            serverEnv.YOUTUBE_OAUTH_CLIENT_ID &&
            serverEnv.YOUTUBE_OAUTH_CLIENT_SECRET &&
            serverEnv.YOUTUBE_OAUTH_REFRESH_TOKEN,
        );

        if (serverEnv.YOUTUBE_DATA_API_STUB_MODE || !authConfigured) {
            return {
                providerName: "youtube_data_api",
                success: true,
                uploadState: "stubbed",
                providerVideoId: null,
                providerResponseId: `stub_req_${Math.random().toString(36).slice(2, 10)}`,
                scheduledFor: input.scheduledFor,
                message: authConfigured
                    ? "YouTube Data API provider is running in safe stub mode"
                    : "YouTube OAuth credentials missing; request stubbed safely",
                raw: {
                    request,
                    mode: "stub",
                    authConfigured,
                },
            };
        }

        return {
            providerName: "youtube_data_api",
            success: false,
            uploadState: "failed",
            providerVideoId: null,
            providerResponseId: null,
            scheduledFor: input.scheduledFor,
            message: "Live YouTube upload is not enabled in this phase",
            raw: {
                request,
                mode: "live_not_implemented",
            },
        };
    },
    async getStatus() {
        const authConfigured = Boolean(
            serverEnv.YOUTUBE_OAUTH_CLIENT_ID &&
            serverEnv.YOUTUBE_OAUTH_CLIENT_SECRET &&
            serverEnv.YOUTUBE_OAUTH_REFRESH_TOKEN,
        );
        const stubMode = serverEnv.YOUTUBE_DATA_API_STUB_MODE;

        return {
            provider: "youtube_data_api",
            healthy: true,
            mode: stubMode ? "stub" : "live",
            message: stubMode
                ? "YouTube provider configured in safe stub mode"
                : authConfigured
                    ? "YouTube provider ready for live integration"
                    : "YouTube provider missing OAuth credentials",
        };
    },
};
