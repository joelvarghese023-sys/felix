"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { KeyRound } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { Button, Input, Label } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";

export default function ResetPasswordPage() {
  const { notify } = useToast();
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [isRecoveryMode, setIsRecoveryMode] = useState(false);
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((event: string) => {
      if (event === "PASSWORD_RECOVERY") {
        setIsRecoveryMode(true);
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Authentication backend is not configured.");
      return;
    }
    setLoading(true);
    const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (err) setError(err.message);
    else setSent(true);
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;
    setLoading(true);
    const { error: err } = await supabase.auth.updateUser({ password: newPassword });
    setLoading(false);
    if (err) {
      setError(err.message);
    } else {
      notify({ title: "Password updated successfully", type: "success" });
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16 pb-28">
      <div className="editorial-card p-8 space-y-6">
        <div className="text-center space-y-2">
          <KeyRound className="mx-auto h-8 w-8 text-[#D4AF37]" />
          <h1 className="font-serif-editorial text-3xl font-medium">
            {isRecoveryMode ? "Set New Password" : "Reset Password"}
          </h1>
        </div>

        {error && (
          <div role="alert" className="border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-400">
            {error}
          </div>
        )}

        {isRecoveryMode ? (
          <form onSubmit={handleUpdatePassword} className="space-y-4">
            <div>
              <Label htmlFor="new-pw">New Password</Label>
              <Input
                id="new-pw"
                type="password"
                minLength={8}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <Button type="submit" variant="gold" className="w-full" disabled={loading}>
              {loading ? "Updating..." : "Update Password"}
            </Button>
          </form>
        ) : sent ? (
          <p className="text-center text-sm text-[var(--text-secondary)]">
            If an account exists for <span className="text-[var(--text-primary)]">{email}</span>, a password reset link has been sent.
          </p>
        ) : (
          <form onSubmit={handleRequestReset} className="space-y-4">
            <div>
              <Label htmlFor="reset-email">Account Email</Label>
              <Input
                id="reset-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>
            <Button type="submit" variant="gold" className="w-full" disabled={loading}>
              {loading ? "Sending..." : "Send Reset Link"}
            </Button>
          </form>
        )}

        <div className="border-t border-[var(--border-subtle)] pt-4 text-center text-xs">
          <Link href="/login" className="text-[var(--accent-gold)] hover:underline">
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
