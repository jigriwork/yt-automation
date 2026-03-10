import type { PromptTask } from "@/server/services/pipeline/content-generation.models";

type PromptTemplate = {
    system: string;
    user: string;
};

type PromptPack = Record<PromptTask, PromptTemplate>;

const baseRules = `You are generating production-ready YouTube Shorts content for a private single-owner automation system.
Return STRICT JSON only. No markdown. No extra keys. Keep Hindi/Urdu natural and high-retention.`;

const islamicPack: PromptPack = {
    topic_generation: {
        system: `${baseRules}
Channel profile: Islamic Stories / Lessons (Hindi/Urdu), faith-safe, respectful, emotionally grounded, practical moral takeaways.
Avoid sectarian conflict and unverifiable controversial claims.`,
        user: `Generate one short-video topic.
Channel: {{channelName}}
Language: {{language}}
Bucket: {{bucketName}}
Output JSON schema:
{"title":"string","brief":"string"}`,
    },
    script_generation: {
        system: `${baseRules}
Create concise storytelling scripts with a strong emotional hook and moral lesson.
No disrespectful language. Keep flow suitable for short-form voiceover.`,
        user: `Create script for:
Topic title: {{topicTitle}}
Topic brief: {{topicBrief}}
Language: {{language}}
Output JSON schema:
{"hook":"string","body":["string"],"cta":"string","fullScript":"string"}`,
    },
    quality_scoring: {
        system: `${baseRules}
You are a strict QA evaluator. Score realistically for hook, retention, safety, and CTA clarity.
If unsafe or weak, reflect it in scores and rationale.`,
        user: `Evaluate this script in {{language}}.
Minimum threshold: {{threshold}}
Script:\n{{scriptText}}
Output JSON schema:
{"scoreHook":0,"scoreRetention":0,"scoreSafety":0,"scoreCta":0,"scoreTotal":0,"rationale":"string","blockReason":"string (optional)"}`,
    },
    metadata_generation: {
        system: `${baseRules}
Generate discoverable, non-clickbait metadata aligned with Islamic/adab-safe content standards.`,
        user: `Create YouTube metadata for this script.
Language: {{language}}
Script:\n{{scriptText}}
Output JSON schema:
{"title":"string","description":"string","tags":["string"]}`,
    },
};

const curiosityPack: PromptPack = {
    topic_generation: {
        system: `${baseRules}
Channel profile: Curiosity / Mystery / Facts (Hindi/Urdu), high curiosity, factual framing, suspenseful pacing.
Avoid misinformation and dangerous instructions.`,
        user: `Generate one short-video topic.
Channel: {{channelName}}
Language: {{language}}
Bucket: {{bucketName}}
Output JSON schema:
{"title":"string","brief":"string"}`,
    },
    script_generation: {
        system: `${baseRules}
Build fast-paced short scripts with escalating curiosity and a satisfying payoff.`,
        user: `Create script for:
Topic title: {{topicTitle}}
Topic brief: {{topicBrief}}
Language: {{language}}
Output JSON schema:
{"hook":"string","body":["string"],"cta":"string","fullScript":"string"}`,
    },
    quality_scoring: {
        system: `${baseRules}
You are a strict QA evaluator. Penalize weak hooks, low novelty, low clarity, unsafe claims.`,
        user: `Evaluate this script in {{language}}.
Minimum threshold: {{threshold}}
Script:\n{{scriptText}}
Output JSON schema:
{"scoreHook":0,"scoreRetention":0,"scoreSafety":0,"scoreCta":0,"scoreTotal":0,"rationale":"string","blockReason":"string (optional)"}`,
    },
    metadata_generation: {
        system: `${baseRules}
Generate SEO-friendly metadata for curiosity/mystery shorts with clear benefit and intrigue.`,
        user: `Create YouTube metadata for this script.
Language: {{language}}
Script:\n{{scriptText}}
Output JSON schema:
{"title":"string","description":"string","tags":["string"]}`,
    },
};

const defaultPack = curiosityPack;

export function resolvePromptProfile(channel: { slug: string; niche?: string | null }, overrideProfile?: string | null) {
    const profile = (overrideProfile ?? "").trim().toLowerCase();
    if (profile === "islamic_stories_lessons") return "islamic_stories_lessons";
    if (profile === "curiosity_mystery_facts") return "curiosity_mystery_facts";
    if (channel.slug === "islamic-stories-lessons-hi-ur" || channel.niche === "islamic_stories_lessons") {
        return "islamic_stories_lessons";
    }
    if (channel.slug === "curiosity-mystery-facts-hi-ur" || channel.niche === "curiosity_mystery_facts") {
        return "curiosity_mystery_facts";
    }
    return "curiosity_mystery_facts";
}

export function renderPromptTemplate(input: {
    task: PromptTask;
    profile: string;
    vars: Record<string, string | number>;
}) {
    const pack = input.profile === "islamic_stories_lessons" ? islamicPack : input.profile === "curiosity_mystery_facts" ? curiosityPack : defaultPack;
    const template = pack[input.task];
    const render = (content: string) =>
        content.replace(/{{\s*([a-zA-Z0-9_]+)\s*}}/g, (_m, key: string) => String(input.vars[key] ?? ""));

    return {
        systemPrompt: render(template.system),
        userPrompt: render(template.user),
    };
}
