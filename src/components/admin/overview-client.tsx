"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatBytes, formatDuration } from "@/lib/utils";
import { Badge, Button, Input, Skeleton } from "@/components/ui/primitives";
import type { StorageUsageSummary } from "@/types/database";

interface OverviewResponse {
  overview: {
    totalTracks: number;
    publishedTracks: number;
    draftTracks: number;
    totalAlbums: number;
    totalPlaylists: number;
    totalListeners: number;
    totalQualifiedPlays: number;
    totalListenedSeconds: number;
    averageListeningSeconds: number;
    completionRatePct: number;
    uniqueListeners: number;
    storageSummary: StorageUsageSummary;
  };
  charts: {
    dailyTrend: Array<{
      date: string;
      plays: number;
      listeningMinutes: number;
      completions: number;
    }>;
    popularTracks: Array<{
      trackId: string;
      title: string;
      genre: string;
      plays: number;
      listenedSeconds: number;
      completions: number;
    }>;
    popularGenres: Array<{ genre: string; plays: number }>;
  };
  recentUploads: Array<{ id: string; title: string; status: string; created_at: string }>;
  recentEnquiries: Array<{
    id: string;
    full_name: string;
    service_required: string;
    status: string;
    created_at: string;
  }>;
  recentActivity: Array<{
    id: string;
    action: string;
    entity_type: string;
    created_at: string;
  }>;
}

export function OverviewClient() {
  const [range, setRange] = useState<"today" | "7d" | "30d" | "90d" | "custom">("30d");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ range });
    if (range === "custom" && fromDate && toDate) {
      params.set("from", fromDate);
      params.set("to", toDate);
    }
    const res = await fetch(`/api/admin/overview?${params.toString()}`);
    if (res.ok) {
      const json = await res.json();
      setData(json);
    }
    setLoading(false);
  }, [fromDate, range, toDate]);

  useEffect(() => {
    if (range !== "custom" || (fromDate && toDate)) {
      const t = setTimeout(() => {
        void fetchOverview();
      }, 0);
      return () => clearTimeout(t);
    }
  }, [fetchOverview, fromDate, range, toDate]);

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (!data) {
    return <p className="text-sm text-[var(--text-secondary)]">Unable to load dashboard analytics.</p>;
  }

  const { overview, charts, recentUploads, recentEnquiries, recentActivity } = data;
  const storage = overview.storageSummary;

  const kpis = [
    { label: "Total Tracks", value: overview.totalTracks },
    { label: "Published Tracks", value: overview.publishedTracks },
    { label: "Draft / Processing", value: overview.draftTracks },
    { label: "Albums & EPs", value: overview.totalAlbums },
    { label: "Playlists", value: overview.totalPlaylists },
    { label: "Registered Listeners", value: overview.totalListeners },
    { label: "Qualified Plays (≥30s)", value: overview.totalQualifiedPlays },
    { label: "Listening Time", value: formatDuration(overview.totalListenedSeconds) },
    { label: "Avg Session Listen", value: formatDuration(overview.averageListeningSeconds) },
    { label: "Completion Rate", value: `${overview.completionRatePct}%` },
    { label: "Unique Sessions", value: overview.uniqueListeners },
    {
      label: "Storage Consumed",
      value: `${formatBytes(storage.totalBytes)} / ${formatBytes(storage.quotaBytes)}`,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header & Date Filters */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent-gold)]">
            Live Database Telemetry
          </p>
          <h1 className="mt-1 font-serif-editorial text-3xl font-medium sm:text-4xl">
            Studio Overview & Analytics
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["today", "7d", "30d", "90d", "custom"] as const).map((r) => (
            <Button
              key={r}
              variant={range === r ? "gold" : "outline"}
              size="sm"
              onClick={() => setRange(r)}
            >
              {r === "today" ? "Today" : r === "custom" ? "Custom" : `Last ${r}`}
            </Button>
          ))}
          {range === "custom" && (
            <div className="flex items-center gap-2">
              <Input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                aria-label="Start date"
                className="h-8 w-36 text-xs"
              />
              <Input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                aria-label="End date"
                className="h-8 w-36 text-xs"
              />
            </div>
          )}
        </div>
      </div>

      {/* Storage Guardrail Banner */}
      {storage.isWarning && (
        <div className="border border-amber-500/50 bg-amber-500/10 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span>
            Storage warning: {storage.usedPct.toFixed(1)}% of configured free allowance used (
            {formatBytes(storage.totalBytes)} of {formatBytes(storage.quotaBytes)}).
          </span>
          <Link href="/admin/storage" className="font-semibold text-[#D4AF37] underline">
            Manage Storage & Cleanup →
          </Link>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="editorial-card p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
              {k.label}
            </p>
            <p className="mt-2 font-serif-editorial text-2xl font-medium text-[var(--text-primary)]">
              {k.value}
            </p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="editorial-card p-5 space-y-4">
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent-gold)]">
            Qualified Plays & Listening Minutes
          </h2>
          {charts.dailyTrend.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={charts.dailyTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#8C8678" }} />
                  <YAxis tick={{ fontSize: 10, fill: "#8C8678" }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#191919",
                      border: "1px solid rgba(212,175,55,0.4)",
                      fontSize: "12px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="plays"
                    name="Qualified Plays"
                    stroke="#D4AF37"
                    fill="#D4AF37"
                    fillOpacity={0.22}
                  />
                  <Area
                    type="monotone"
                    dataKey="listeningMinutes"
                    name="Minutes Streamed"
                    stroke="#E8D6AE"
                    fill="#E8D6AE"
                    fillOpacity={0.12}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-16 text-center text-xs text-[var(--text-muted)]">
              No playback events recorded for this date range yet.
            </p>
          )}
        </div>

        <div className="editorial-card p-5 space-y-4">
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent-gold)]">
            Most Played Tracks
          </h2>
          {charts.popularTracks.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.popularTracks}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="title" tick={{ fontSize: 10, fill: "#8C8678" }} />
                  <YAxis tick={{ fontSize: 10, fill: "#8C8678" }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#191919",
                      border: "1px solid rgba(212,175,55,0.4)",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="plays" name="Qualified Plays" fill="#D4AF37" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-16 text-center text-xs text-[var(--text-muted)]">
              Track playback rankings will populate automatically from live listener streams.
            </p>
          )}
        </div>
      </div>

      {/* Recent Uploads, Enquiries, Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="editorial-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent-gold)]">
              Recent Uploads
            </h2>
            <Link href="/admin/tracks" className="text-[11px] text-[var(--text-muted)] hover:text-[#D4AF37]">
              Manage →
            </Link>
          </div>
          {recentUploads.length > 0 ? (
            <ul className="space-y-2 text-xs">
              {recentUploads.map((t) => (
                <li key={t.id} className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                  <span className="truncate">{t.title}</span>
                  <Badge variant={t.status === "published" ? "gold" : "default"}>{t.status}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-[var(--text-muted)]">No tracks uploaded yet.</p>
          )}
        </div>

        <div className="editorial-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent-gold)]">
              Recent Enquiries
            </h2>
            <Link href="/admin/enquiries" className="text-[11px] text-[var(--text-muted)] hover:text-[#D4AF37]">
              View All →
            </Link>
          </div>
          {recentEnquiries.length > 0 ? (
            <ul className="space-y-2 text-xs">
              {recentEnquiries.map((e) => (
                <li key={e.id} className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{e.full_name}</p>
                    <p className="truncate text-[11px] text-[var(--text-muted)]">{e.service_required}</p>
                  </div>
                  <Badge variant={e.status === "new" ? "gold" : "default"}>{e.status}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-[var(--text-muted)]">No booking enquiries yet.</p>
          )}
        </div>

        <div className="editorial-card p-5 space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent-gold)]">
            Admin Audit Trail
          </h2>
          {recentActivity.length > 0 ? (
            <ul className="space-y-2 text-xs">
              {recentActivity.slice(0, 6).map((a) => (
                <li key={a.id} className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                  <span className="font-mono text-[11px]">{a.action}</span>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {new Date(a.created_at).toLocaleDateString()}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-[var(--text-muted)]">No administrative actions logged yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
