import path from "node:path";
import { serverEnv } from "@/lib/server-env";

function safeSegment(input: string) {
    return input.replace(/[^a-zA-Z0-9_-]/g, "-").toLowerCase();
}

export function buildArtifactPlan(input: {
    channelSlug: string;
    topicId: string;
    scriptId: string;
    metadataId: string;
    packageId: string;
}) {
    const root = serverEnv.ARTIFACT_STORAGE_ROOT;
    const channel = safeSegment(input.channelSlug);
    const packageFolder = safeSegment(input.packageId);

    const base = path.posix.join(root, channel, packageFolder);

    return {
        root,
        base,
        scriptOutput: path.posix.join(base, "script", `${input.scriptId}.txt`),
        metadataOutput: path.posix.join(base, "metadata", `${input.metadataId}.json`),
        thumbnail: {
            plannedPng: path.posix.join(base, "thumbnail", "thumbnail.png"),
            plannedWebp: path.posix.join(base, "thumbnail", "thumbnail.webp"),
        },
        audio: {
            plannedMp3: path.posix.join(base, "audio", "voiceover.mp3"),
        },
        video: {
            plannedMp4: path.posix.join(base, "video", "rendered.mp4"),
            plannedProject: path.posix.join(base, "video", "project.json"),
        },
    };
}
