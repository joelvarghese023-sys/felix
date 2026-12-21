"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogIn, ShieldCheck } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { getPublicEnv } from "@/lib/env";
import { Button, Input, Label } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";

export default function LoginPage() {
  const router = useRouter();
  const { notify } = useToast();
  const { googleOAuthEnabled } = getPublicEnv();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Authentication backend is not configured yet in this environment.");
      return;
    }

    setLoading(true);
    const { data, error: signInErr } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    setLoading(false);

    if (signInErr || !data.user) {
      setError(signInErr?.message || "Invalid email or password.");
      return;
    }

    // Best-effort lightweight login timestamp (silently skipped if migration 0005 isn't run yet)
    try {
      await supabase.rpc("record_login_event", { p_provider: "email" });
    } catch {
      // non-blocking
    }

    // Check role via user_roles
    const { data: roleRow } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", data.user.id)
      .maybeSingle();

    notify({ title: "Signed in", type: "success" });
    const params = new URLSearchParams(window.location.search);
    const nextPath = params.get("next");
    if (roleRow?.role === "admin") {
      router.push(nextPath && nextPath.startsWith("/admin") ? nextPath : "/admin");
    } else {
      router.push(nextPath && !nextPath.startsWith("/admin") ? nextPath : "/account");
    }
    router.refresh();
  };

  const handleGoogleLogin = async () => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16 pb-28">
      <div className="editorial-card p-8 space-y-6">
        <div className="space-y-2 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent-gold)]">
            musicbyfelix Access
          </p>
          <h1 className="font-serif-editorial text-3xl font-medium">Sign In</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Access your saved favourites, personal playlists, and listening history.
          </p>
        </div>

        {error && (
          <div role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-400">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <Label htmlFor="login-email">Email Address</Label>
            <Input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="listener@example.com"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <Label htmlFor="login-password">Password</Label>
              <Link
                href="/reset-password"
                className="text-[11px] text-[var(--accent-gold)] hover:underline mb-1.5"
              >
                Forgot password?
              </Link>
            </div>
            <Input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
            />
          </div>

          <Button type="submit" variant="gold" className="w-full" disabled={loading}>
            <LogIn className="h-4 w-4" />
            {loading ? "Signing In..." : "Sign In"}
          </Button>
        </form>

        {googleOAuthEnabled && (
          <Button variant="outline" className="w-full" onClick={handleGoogleLogin}>
            Continue with Google
          </Button>
        )}

        <div className="border-t border-[var(--border-subtle)] pt-4 text-center text-xs text-[var(--text-secondary)] space-y-2">
          <p>
            New listener?{" "}
            <Link href="/register" className="text-[var(--accent-gold)] hover:underline">
              Create an account
            </Link>
          </p>
          <p className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
            Public streaming never requires an account.
          </p>
        </div>
      </div>
    </div>
  );
}
