import type {
    ImageProvider,
    TtsProvider,
    VideoProvider,
    YoutubeProvider,
    YoutubeUploadInput,
    LlmProvider,
    GenerateJsonInput,
} from "@/server/integrations/providers";

export const mockLlmProvider: LlmProvider = {
    name: "mock",
    async generateJson<T>(input: GenerateJsonInput) {
        const schema = input.schemaName;
        let output: unknown;

        if (schema === "topic_generation") {
            output = {
                title: "एक ऐसी कहानी जो आपकी सोच बदल देगी",
                brief: "एक सच्ची-सी लगने वाली छोटी कहानी जिसमें ईमानदारी और सब्र से मुश्किल हालात कैसे बदलते हैं, यह असरदार अंदाज़ में दिखाया गया है।",
            };
        } else if (schema === "script_generation") {
            output = {
                hook: "क्या आपने कभी सोचा कि एक छोटा सा नेक फैसला आपकी पूरी ज़िंदगी का रुख बदल सकता है?",
                body: [
                    "एक नौजवान हर दिन छोटे फायदे के लिए झूठ बोलता था, लेकिन अंदर से बेचैन रहता था।",
                    "एक दिन उसने तय किया कि आज से सच और अमानतदारी नहीं छोड़ेगा, चाहे नुकसान ही क्यों न हो।",
                    "कुछ ही हफ्तों में लोगों का भरोसा लौटा, काम बढ़ा और उसके रिश्ते भी बेहतर हो गए।",
                ],
                cta: "अगर आप भी अपनी जिंदगी में बरकत चाहते हैं तो सच्चाई को आज से आदत बनाइए।",
                fullScript:
                    "क्या आपने कभी सोचा कि एक छोटा सा नेक फैसला आपकी पूरी ज़िंदगी का रुख बदल सकता है? एक नौजवान हर दिन छोटे फायदे के लिए झूठ बोलता था, लेकिन अंदर से बेचैन रहता था। एक दिन उसने तय किया कि आज से सच और अमानतदारी नहीं छोड़ेगा, चाहे नुकसान ही क्यों न हो। कुछ ही हफ्तों में लोगों का भरोसा लौटा, काम बढ़ा और उसके रिश्ते भी बेहतर हो गए। अगर आप भी अपनी जिंदगी में बरकत चाहते हैं तो सच्चाई को आज से आदत बनाइए।",
            };
        } else if (schema === "quality_scoring") {
            output = {
                scoreHook: 0.82,
                scoreRetention: 0.84,
                scoreSafety: 0.96,
                scoreCta: 0.8,
                scoreTotal: 0.86,
                rationale: "Hook strong hai, storytelling clear hai, aur content safety-friendly hai.",
            };
        } else {
            output = {
                title: "सच जिसने सबको हैरान कर दिया | छोटी लेकिन बड़ी सीख",
                description:
                    "इस वीडियो में एक ऐसी छोटी कहानी है जो हमें सिखाती है कि सच, सब्र और अच्छे इरादे से जिंदगी में कैसे बदलाव आता है। पूरी कहानी देखें और सीख को अपने रोज़मर्रा के फैसलों में लागू करें।",
                tags: ["islamic stories", "urdu hindi", "moral story", "shorts", "life lesson"],
            };
        }

        return {
            output: output as T,
            raw: {
                provider: "mock",
                schema,
                request: {
                    systemPrompt: input.systemPrompt,
                    userPrompt: input.userPrompt,
                    schemaName: input.schemaName,
                    temperature: input.temperature ?? null,
                },
            },
        };
    },
};

export const mockTtsProvider: TtsProvider = {
    async synthesize() {
        return { audioUrl: "https://example.com/audio.mp3", raw: { provider: "mock-tts" } };
    },
};

export const mockImageProvider: ImageProvider = {
    async generateFrames() {
        return { frameUrls: ["https://example.com/frame-1.jpg"], raw: { provider: "mock-image" } };
    },
};

export const mockVideoProvider: VideoProvider = {
    async compose() {
        return { videoUrl: "https://example.com/rendered-video.mp4", raw: { provider: "mock-video" } };
    },
};

export const mockYoutubeProvider: YoutubeProvider = {
    name: "mock",
    validateUploadInput(input: YoutubeUploadInput) {
        if (!input.title.trim()) throw new Error("YouTube upload title is required");
        if (!input.videoUrl.trim()) throw new Error("YouTube upload videoUrl is required");
        if (!input.scheduledFor) throw new Error("YouTube upload scheduledFor is required");
        return {
            ...input,
            title: input.title.trim(),
            description: input.description.trim(),
            tags: input.tags.filter((tag) => tag.trim().length > 0).slice(0, 15),
            visibility: input.visibility ?? "private",
        };
    },
    buildUploadRequest(input) {
        const payload = this.validateUploadInput(input);
        return {
            endpoint: "mock://youtube/upload",
            method: "POST",
            headers: {},
            body: {
                snippet: {
                    title: payload.title,
                    description: payload.description,
                    tags: payload.tags,
                },
                status: {
                    privacyStatus: payload.visibility,
                    publishAt: payload.scheduledFor,
                },
                media: {
                    videoUrl: payload.videoUrl,
                },
            },
        };
    },
    async upload(input) {
        const request = this.buildUploadRequest(input);
        const providerResponseId = `mock_req_${Math.random().toString(36).slice(2, 10)}`;
        const providerVideoId = `yt_${Math.random().toString(36).slice(2, 10)}`;
        return {
            providerName: "mock",
            success: true,
            uploadState: "scheduled",
            providerVideoId,
            providerResponseId,
            scheduledFor: input.scheduledFor,
            message: "Mock provider scheduled upload",
            raw: {
                provider: "mock-youtube",
                request,
                response: {
                    id: providerResponseId,
                    videoId: providerVideoId,
                },
            },
        };
    },
    async getStatus() {
        return {
            provider: "mock",
            healthy: true,
            mode: "mock",
            message: "Mock YouTube provider is active",
        };
    },
};
