"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertTriangle, HardDrive, Trash2 } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { Badge, Button } from "@/components/ui/primitives";
import { formatBytes } from "@/lib/utils";
import type { StorageUsageSummary } from "@/types/database";

interface StoragePayload {
  summary: StorageUsageSummary;
  perTrack: Array<{
    trackId: string;
    title: string;
    status: string;
    totalBytes: number;
    originalBytes: number;
    streamingBytes: number;
  }>;
  recentSessions: Array<{
    id: string;
    original_filename: string;
    upload_mode: string;
    expected_size_bytes: number;
    status: string;
    created_at: string;
  }>;
}

export default function AdminStoragePage() {
  const { notify } = useToast();
  const [data, setData] = useState<StoragePayload | null>(null);
  const [cleaning, setCleaning] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/storage");
    if (res.ok) setData(await res.json());
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const handleCleanup = async () => {
    setCleaning(true);
    const res = await fetch("/api/admin/storage/cleanup", { method: "POST" });
    const json = await res.json();
    setCleaning(false);
    if (res.ok) {
      notify({
        title: "Orphan cleanup complete",
        description: `Cleaned ${json.cleanedSessions} expired session(s) and ${json.cleanedObjects} orphaned object(s).`,
        type: "success",
      });
      load();
    }
  };

  if (!data) {
    return <p className="text-sm text-[var(--text-muted)]">Loading storage metrics...</p>;
  }

  const { summary, perTrack, recentSessions } = data;
  const cat = summary.byCategory;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent-gold)]">
            Free-Tier Cost Guardrails (₹0/mo Safe)
          </p>
          <h1 className="mt-1 font-serif-editorial text-3xl font-medium sm:text-4xl">
            Storage Management & Quotas
          </h1>
        </div>
        <Button variant="outline" onClick={handleCleanup} disabled={cleaning}>
          <Trash2 className="h-4 w-4" />
          {cleaning ? "Cleaning..." : "Run Orphan & Temp Cleanup"}
        </Button>
      </div>

      {summary.isQuotaExceeded && (
        <div className="border border-red-500/60 bg-red-500/10 p-4 flex items-center gap-3 text-xs text-red-300">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <span>
            Storage quota reached ({formatBytes(summary.totalBytes)} / {formatBytes(summary.quotaBytes)}). New uploads are blocked automatically to prevent unexpected charges.
          </span>
        </div>
      )}

      {/* Quota Progress */}
      <div className="editorial-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HardDrive className="h-5 w-5 text-[#D4AF37]" />
            <span className="font-serif-editorial text-2xl">
              {formatBytes(summary.totalBytes)} used of {formatBytes(summary.quotaBytes)}
            </span>
          </div>
          <span className="font-mono text-xs text-[var(--text-muted)]">
            {formatBytes(summary.remainingBytes)} remaining ({summary.usedPct.toFixed(1)}%)
          </span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]">
          <div
            className={`h-full rounded-full transition-all ${summary.isWarning ? "bg-amber-400" : "bg-[#D4AF37]"}`}
            style={{ width: `${summary.usedPct}%` }}
          />
        </div>
      </div>

      {/* Category Breakdown */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: "Original Audio (Private)", bytes: cat.original_audio },
          { label: "Streaming Audio", bytes: cat.streaming_audio },
          { label: "Artwork", bytes: cat.artwork },
          { label: "Artist Photos", bytes: cat.artist_photo },
          { label: "A/B Comparisons", bytes: cat.comparison_audio },
          { label: "Temp / Pending", bytes: cat.temp_upload },
        ].map((item) => (
          <div key={item.label} className="editorial-card p-4">
            <p className="text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
              {item.label}
            </p>
            <p className="mt-2 font-mono text-lg font-medium">{formatBytes(item.bytes)}</p>
          </div>
        ))}
      </div>

      {/* Per-Track Storage */}
      <div className="editorial-card overflow-x-auto">
        <h2 className="border-b border-[var(--border-subtle)] p-4 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent-gold)]">
          Storage Usage Per Track
        </h2>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--border-subtle)] text-[10px] uppercase text-[var(--text-muted)]">
            <tr>
              <th className="p-3">Track</th>
              <th className="p-3">Status</th>
              <th className="p-3">Original Master</th>
              <th className="p-3">Streaming Asset</th>
              <th className="p-3">Total</th>
            </tr>
          </thead>
          <tbody>
            {perTrack.map((t) => (
              <tr key={t.trackId} className="border-b border-[var(--border-subtle)]">
                <td className="p-3 font-medium">{t.title}</td>
                <td className="p-3"><Badge>{t.status}</Badge></td>
                <td className="p-3 font-mono">{formatBytes(t.originalBytes)}</td>
                <td className="p-3 font-mono">{formatBytes(t.streamingBytes)}</td>
                <td className="p-3 font-mono text-[#D4AF37]">{formatBytes(t.totalBytes)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Upload Sessions */}
      <div className="editorial-card overflow-x-auto">
        <h2 className="border-b border-[var(--border-subtle)] p-4 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent-gold)]">
          Recent Upload Sessions
        </h2>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--border-subtle)] text-[10px] uppercase text-[var(--text-muted)]">
            <tr>
              <th className="p-3">Filename</th>
              <th className="p-3">Mode</th>
              <th className="p-3">Expected Size</th>
              <th className="p-3">Status</th>
              <th className="p-3">Date</th>
            </tr>
          </thead>
          <tbody>
            {recentSessions.map((s) => (
              <tr key={s.id} className="border-b border-[var(--border-subtle)]">
                <td className="p-3">{s.original_filename}</td>
                <td className="p-3 uppercase">{s.upload_mode}</td>
                <td className="p-3 font-mono">{formatBytes(s.expected_size_bytes)}</td>
                <td className="p-3"><Badge>{s.status}</Badge></td>
                <td className="p-3 text-[var(--text-muted)]">
                  {new Date(s.created_at).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
