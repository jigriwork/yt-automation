import type { ReactNode } from "react";

export function PageShell({ title, children }: { title: string; children: ReactNode }) {
    return (
        <div className="min-h-screen bg-slate-950 text-slate-100">
            <div className="mx-auto max-w-6xl px-6 py-10">
                <h1 className="text-2xl font-semibold">{title}</h1>
                <div className="mt-6 rounded-xl border border-slate-800 bg-slate-900/60 p-6">{children}</div>
            </div>
        </div>
    );
}
