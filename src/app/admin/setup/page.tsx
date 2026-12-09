"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { Button, Input, Label } from "@/components/ui/primitives";

export default function AdminBootstrapPage() {
  const [token, setToken] = useState("");
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("Felix");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  const handleInit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    const res = await fetch("/api/admin/bootstrap", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, email, password, displayName }),
    });
    const data = await res.json();
    setLoading(false);
    setResult({
      ok: res.ok,
      message: res.ok ? data.message : data.error || "Initialization failed",
    });
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16 pb-28">
      <div className="editorial-card p-8 space-y-6">
        <div className="text-center space-y-2">
          <ShieldCheck className="mx-auto h-9 w-9 text-[#D4AF37]" />
          <h1 className="font-serif-editorial text-3xl font-medium">
            Initialize Producer Admin
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            One-time setup gated by <code className="text-[#D4AF37]">ADMIN_INIT_TOKEN</code>. Disabled automatically once the first administrator is created.
          </p>
        </div>

        {result && (
          <div
            role="status"
            className={`border p-3.5 text-xs ${
              result.ok
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                : "border-red-500/40 bg-red-500/10 text-red-400"
            }`}
          >
            {result.message}
          </div>
        )}

        <form onSubmit={handleInit} className="space-y-4">
          <div>
            <Label htmlFor="init-token">Server Initialization Token</Label>
            <Input
              id="init-token"
              type="password"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="init-name">Producer Display Name</Label>
            <Input
              id="init-name"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="init-email">Administrator Email</Label>
            <Input
              id="init-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="init-pw">Password (Min 12 Characters)</Label>
            <Input
              id="init-pw"
              type="password"
              minLength={12}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <Button type="submit" variant="gold" className="w-full" disabled={loading}>
            {loading ? "Initializing..." : "Create Administrator"}
          </Button>
        </form>

        <div className="text-center text-xs">
          <Link href="/login" className="text-[var(--accent-gold)] hover:underline">
            Proceed to Login →
          </Link>
        </div>
      </div>
    </div>
  );
}
