import { serverEnv } from "@/lib/server-env";
import { mockLlmProvider } from "@/server/integrations/adapters/mock.provider";
import { openaiLlmProvider } from "@/server/integrations/adapters/openai.provider";
import type { LlmProvider, TextGenerationProviderName } from "@/server/integrations/providers";
import { getActiveTextProvider } from "@/server/services/system-settings.service";

export async function getActiveLlmProvider(): Promise<LlmProvider> {
    const configured = await getActiveTextProvider();
    const selected = (configured ?? serverEnv.ACTIVE_TEXT_PROVIDER) as TextGenerationProviderName;

    if (selected === "openai") return openaiLlmProvider as LlmProvider;
    return mockLlmProvider as LlmProvider;
}
