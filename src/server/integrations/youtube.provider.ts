import { serverEnv } from "@/lib/server-env";
import { mockYoutubeProvider } from "@/server/integrations/adapters/mock.provider";
import { youtubeDataApiProvider } from "@/server/integrations/adapters/youtube-data-api.provider";
import type { YoutubeProvider, YoutubeProviderName } from "@/server/integrations/providers";
import { getActiveYoutubeProvider } from "@/server/services/system-settings.service";

export async function getYoutubeProvider(): Promise<YoutubeProvider> {
    const configured = await getActiveYoutubeProvider();
    const selected = (configured ?? serverEnv.ACTIVE_YOUTUBE_PROVIDER) as YoutubeProviderName;

    if (selected === "youtube_data_api") return youtubeDataApiProvider;
    return mockYoutubeProvider;
}
