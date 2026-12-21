"use client";

import React, { useState } from "react";
import Link from "next/link";
import { MailCheck, UserPlus } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { Button, Input, Label } from "@/components/ui/primitives";

export default function RegisterPage() {
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentVerification, setSentVerification] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Authentication backend is not configured yet in this environment.");
      return;
    }

    setLoading(true);
    const { error: signUpErr } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: displayName },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/account`,
      },
    });
    setLoading(false);

    if (signUpErr) {
      setError(signUpErr.message);
      return;
    }

    setSentVerification(true);
  };

  if (sentVerification) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 pb-28">
        <div className="editorial-card border-[#D4AF37] p-8 text-center space-y-4">
          <MailCheck className="mx-auto h-10 w-10 text-[#D4AF37]" />
          <h1 className="font-serif-editorial text-3xl font-medium">Verify Your Email</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            A verification link has been sent to <span className="text-[var(--text-primary)]">{email}</span>. Click the link to confirm your account and access your listener dashboard.
          </p>
          <Link
            href="/login"
            className="inline-block rounded-full border border-[var(--border-gold)] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent-gold)]"
          >
            Return to Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16 pb-28">
      <div className="editorial-card p-8 space-y-6">
        <div className="space-y-2 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent-gold)]">
            Listener Membership
          </p>
          <h1 className="font-serif-editorial text-3xl font-medium">Create Account</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Save favourite tracks & albums, create personal playlists, and sync preferences across devices.
          </p>
        </div>

        {error && (
          <div role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-400">
            {error}
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <Label htmlFor="reg-name">Display Name</Label>
            <Input
              id="reg-name"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your name"
            />
          </div>

          <div>
            <Label htmlFor="reg-email">Email Address</Label>
            <Input
              id="reg-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="listener@example.com"
            />
          </div>

          <div>
            <Label htmlFor="reg-password">Password (Min 8 Characters)</Label>
            <Input
              id="reg-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
            />
          </div>

          <Button type="submit" variant="gold" className="w-full" disabled={loading}>
            <UserPlus className="h-4 w-4" />
            {loading ? "Creating Account..." : "Create Free Listener Account"}
          </Button>
        </form>

        <p className="border-t border-[var(--border-subtle)] pt-4 text-center text-xs text-[var(--text-secondary)]">
          Already have an account?{" "}
          <Link href="/login" className="text-[var(--accent-gold)] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
