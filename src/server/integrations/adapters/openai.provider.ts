import { serverEnv } from "@/lib/server-env";
import type { Json } from "@/types/database";
import type { LlmProvider } from "@/server/integrations/providers";

type GenerateJsonInput = {
    systemPrompt: string;
    userPrompt: string;
    schemaName: string;
    temperature?: number;
};

function toJson(value: unknown): Json {
    if (value === null) return null;
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return value;
    if (Array.isArray(value)) return value.map((item) => toJson(item));
    if (typeof value === "object") {
        const entries = Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, toJson(v)]);
        return Object.fromEntries(entries);
    }
    return String(value);
}

function extractJson(content: string) {
    const trimmed = content.trim();
    if (trimmed.startsWith("{") && trimmed.endsWith("}")) return trimmed;

    const fenced = trimmed.match(/```json\s*([\s\S]*?)```/i)?.[1] ?? trimmed.match(/```\s*([\s\S]*?)```/i)?.[1];
    if (fenced) {
        const candidate = fenced.trim();
        if (candidate.startsWith("{") && candidate.endsWith("}")) return candidate;
    }

    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) return trimmed.slice(start, end + 1);

    throw new Error("OpenAI response did not include a JSON object");
}

export const openaiLlmProvider: LlmProvider = {
    name: "openai",
    async generateJson<T>(input: GenerateJsonInput) {
        if (!serverEnv.OPENAI_API_KEY) {
            throw new Error("OPENAI_API_KEY is required when ACTIVE_TEXT_PROVIDER=openai");
        }

        const response = await fetch(`${serverEnv.OPENAI_BASE_URL}/chat/completions`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${serverEnv.OPENAI_API_KEY}`,
            },
            body: JSON.stringify({
                model: serverEnv.OPENAI_TEXT_MODEL,
                temperature: input.temperature ?? 0.4,
                messages: [
                    { role: "system", content: input.systemPrompt },
                    { role: "user", content: input.userPrompt },
                ],
            }),
        });

        const raw = (await response.json()) as Record<string, unknown>;
        if (!response.ok) {
            throw new Error(`OpenAI API failed (${response.status}): ${JSON.stringify(raw)}`);
        }

        const content =
            (raw.choices as Array<{ message?: { content?: string } }> | undefined)?.[0]?.message?.content ?? "";
        const parsed = JSON.parse(extractJson(content)) as T;

        return { output: parsed, raw: toJson(raw) };
    },
};
