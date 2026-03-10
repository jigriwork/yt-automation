import { z } from "zod";
import { getActiveLlmProvider } from "@/server/integrations/text-generation.provider";
import { createExceptionLog } from "@/server/services/exception-log.service";
import { renderPromptTemplate, resolvePromptProfile } from "@/server/services/pipeline/prompt-templates";
import type { PromptTask } from "@/server/services/pipeline/content-generation.models";

export async function generateStructuredOutput<T>(input: {
    task: PromptTask;
    schema: z.ZodType<T>;
    channel: { id: string; slug: string; niche?: string | null; name: string; language: string };
    promptProfile?: string | null;
    vars: Record<string, string | number>;
    scope: string;
    refTable: string;
    refId: string;
}) {
    const provider = await getActiveLlmProvider();
    const profile = resolvePromptProfile(input.channel, input.promptProfile);
    const prompt = renderPromptTemplate({
        task: input.task,
        profile,
        vars: {
            channelName: input.channel.name,
            language: input.channel.language,
            ...input.vars,
        },
    });

    const generated = await provider.generateJson<unknown>({
        systemPrompt: prompt.systemPrompt,
        userPrompt: prompt.userPrompt,
        schemaName: input.task,
    });

    const parsed = input.schema.safeParse(generated.output);
    if (!parsed.success) {
        await createExceptionLog({
            scope: input.scope,
            message: `Malformed ${input.task} output`,
            severity: "error",
            refTable: input.refTable,
            refId: input.refId,
            payload: {
                provider: provider.name,
                profile,
                validation: parsed.error.flatten(),
            },
        });
        throw new Error(`Malformed ${input.task} output`);
    }

    return {
        output: parsed.data,
        providerName: provider.name,
        providerRaw: generated.raw,
        profile,
    };
}
