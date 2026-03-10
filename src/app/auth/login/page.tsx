"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [status, setStatus] = useState<string | null>(null);

    async function handleLogin(e: React.FormEvent) {
        e.preventDefault();

        const supabase = createSupabaseBrowserClient();
        const { error } = await supabase.auth.signInWithPassword({
            email: email.trim().toLowerCase(),
            password,
        });

        setStatus(error ? error.message : "Login successful. Redirecting...");
        if (!error) window.location.href = "/dashboard";
    }

    return (
        <main className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-100">
            <form onSubmit={handleLogin} className="w-full max-w-md space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-8">
                <h1 className="text-2xl font-semibold">Owner Login</h1>
                <input
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    type="email"
                    required
                    placeholder="Enter email"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2"
                />
                <div className="relative">
                    <input
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        type={showPassword ? "text" : "password"}
                        required
                        placeholder="Enter password"
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 pr-12"
                    />
                    <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-slate-300 hover:bg-slate-800"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                </div>
                <button type="submit" className="w-full rounded-lg bg-indigo-500 px-4 py-2">Login</button>
                {status ? <p className="text-sm">{status}</p> : null}
            </form>
        </main>
    );
}
