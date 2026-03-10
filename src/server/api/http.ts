import { NextResponse } from "next/server";

export function apiOk<T>(data: T, init?: { status?: number }) {
    return NextResponse.json({ ok: true, data }, { status: init?.status ?? 200 });
}

export function apiError(message: string, init?: { status?: number; code?: string; details?: unknown }) {
    return NextResponse.json(
        {
            ok: false,
            error: {
                code: init?.code ?? "BAD_REQUEST",
                message,
                details: init?.details ?? null,
            },
        },
        { status: init?.status ?? 400 },
    );
}

export async function safeParseJson(request: Request): Promise<unknown> {
    const text = await request.text();
    if (!text.trim()) return {};
    return JSON.parse(text) as unknown;
}
