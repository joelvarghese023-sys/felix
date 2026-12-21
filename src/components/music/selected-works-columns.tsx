"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  Columns3,
  ExternalLink,
  Pause,
  Play,
  Table2,
  AlertTriangle,
} from "lucide-react";
import { usePlayer } from "@/components/audio/player-context";
import { InteractiveWaveform } from "@/components/audio/waveform";
import { Badge, Button } from "@/components/ui/primitives";
import { cn, formatDuration } from "@/lib/utils";
import type { PlayableTrack } from "@/types/database";
import type { SelectedWorkItem } from "@/lib/data/public";

function toPlayable(item: SelectedWorkItem): PlayableTrack | null {
  if (!item.streamUrl) return null;
  return {
    id: item.id,
    slug: item.slug,
    title: `${item.number} — ${item.title}`,
    artistName: "Felix Manoj (Instrumental Re-Production)",
    primaryGenre: item.style,
    mood: item.subtitle,
    durationSeconds: item.durationSeconds,
    artworkUrl: null,
    streamUrl: item.streamUrl,
    waveformPeaks: item.waveformPeaks,
    albumTitle: "Selected Production Projects",
    releaseDate: "2026",
  };
}

export function SelectedWorksColumns({
  works,
  portfolioNote,
  driveUrl,
  showAnalysis = false,
  compact = false,
  defaultView = "columns",
}: {
  works: SelectedWorkItem[];
  portfolioNote?: string;
  driveUrl?: string;
  showAnalysis?: boolean;
  compact?: boolean;
  defaultView?: "columns" | "table";
}) {
  const { currentTrack, isPlaying, currentTime, duration, playTrack, playQueue, seek } =
    usePlayer();
  const [view, setView] = useState<"columns" | "table">(defaultView);
  const [analysisExpanded, setAnalysisExpanded] = useState(false);

  const playableQueue = useMemo(
    () =>
      works
        .map(toPlayable)
        .filter((t): t is PlayableTrack => Boolean(t)),
    [works]
  );

  return (
    <div className="space-y-8">
      {/* Minimal Open Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div className="flex flex-wrap items-center gap-4">
          {playableQueue.length > 0 && (
            <Button
              variant="gold"
              size="sm"
              onClick={() => playQueue(playableQueue, 0, "selected-works")}
            >
              <Play className="h-3.5 w-3.5" /> Play All
            </Button>
          )}
          {showAnalysis && view === "columns" && (
            <button
              type="button"
              aria-pressed={analysisExpanded}
              onClick={() => setAnalysisExpanded((v) => !v)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.14em] transition-colors",
                analysisExpanded
                  ? "border-[#D4AF37] bg-[#D4AF37]/10 text-[var(--accent-gold)]"
                  : "border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-gold)] hover:text-[var(--text-primary)]"
              )}
            >
              <Activity className="h-3.5 w-3.5" />
              {analysisExpanded ? "Hide Analysis" : "Audio Analysis"}
            </button>
          )}
          {driveUrl && !compact && (
            <a
              href={driveUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open Google Drive Portfolio in a new tab"
              className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--text-secondary)] hover:text-[var(--accent-gold)]"
            >
              Google Drive
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>

        <div
          className="flex items-center rounded-full border border-[var(--border-subtle)] p-0.5"
          role="group"
          aria-label="Portfolio layout toggle"
        >
          <button
            type="button"
            aria-pressed={view === "columns"}
            onClick={() => setView("columns")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.12em] transition-colors",
              view === "columns"
                ? "bg-[#D4AF37]/15 text-[var(--accent-gold)]"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            )}
          >
            <Columns3 className="h-3.5 w-3.5" /> Columns
          </button>
          <button
            type="button"
            aria-pressed={view === "table"}
            onClick={() => setView("table")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.12em] transition-colors",
              view === "table"
                ? "bg-[#D4AF37]/15 text-[var(--accent-gold)]"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            )}
          >
            <Table2 className="h-3.5 w-3.5" /> Table View
          </button>
        </div>
      </div>

      {/* Airy Multi-Column View */}
      {view === "columns" ? (
        <div className="grid grid-cols-1 gap-7 md:grid-cols-2">
          {works.map((item) => {
            const playable = toPlayable(item);
            const isCurrent = playable ? currentTrack?.id === playable.id : false;
            const isThisPlaying = isCurrent && isPlaying;
            const a = item.analysis;

            return (
              <article
                key={item.id}
                className={cn(
                  "editorial-card flex flex-col justify-between p-7 sm:p-8 gap-6",
                  isCurrent && "border-[#D4AF37] bg-[#D4AF37]/[0.04]"
                )}
              >
                <div className="space-y-5">
                  {/* Header */}
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[var(--text-muted)]">
                        {item.number} · {item.subtitle}
                      </p>
                      <h3 className="font-serif-editorial text-2xl font-medium text-[var(--text-primary)] sm:text-3xl">
                        {item.title}
                      </h3>
                    </div>
                    {playable ? (
                      <span className="shrink-0 font-mono text-xs text-[var(--text-muted)] pt-1">
                        {formatDuration(item.durationSeconds)}
                      </span>
                    ) : (
                      <Badge>Pending</Badge>
                    )}
                  </div>

                  {/* Description only in non-compact view */}
                  {!compact && (
                    <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                      {item.note}
                    </p>
                  )}

                  {/* Minimal Waveform + Play Control */}
                  {playable ? (
                    <div className="flex items-center gap-4 pt-1">
                      <button
                        type="button"
                        onClick={() => playTrack(playable, playableQueue, "selected-works")}
                        aria-label={
                          isThisPlaying ? `Pause ${item.title}` : `Play ${item.title}`
                        }
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#D4AF37] text-[#0A0A0A] transition-transform hover:scale-105 hover:bg-[#E8D6AE]"
                      >
                        {isThisPlaying ? (
                          <Pause className="h-4 w-4" />
                        ) : (
                          <Play className="h-4 w-4 ml-0.5" />
                        )}
                      </button>
                      <div className="min-w-0 flex-1">
                        <InteractiveWaveform
                          peaks={item.waveformPeaks}
                          duration={isCurrent && duration > 0 ? duration : item.durationSeconds}
                          currentTime={isCurrent ? currentTime : 0}
                          isActive={isCurrent}
                          height={36}
                          onSeek={(sec) => {
                            if (isCurrent) seek(sec);
                            else playTrack(playable, playableQueue, "selected-works");
                          }}
                        />
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-[var(--text-muted)] pt-1">
                      Audio upload pending.
                    </p>
                  )}
                </div>

                {/* Expandable FFmpeg Telemetry (Opt-in, zero clutter by default) */}
                {showAnalysis && analysisExpanded && a && (
                  <div className="space-y-4 border-t border-[var(--border-subtle)] pt-5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[var(--text-muted)] font-mono">
                      <span>{a.lufs} LUFS · {a.lra} LU</span>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1",
                          a.truePeakDb > 0 && "text-amber-600 dark:text-amber-400 font-medium"
                        )}
                      >
                        {a.truePeakDb > 0 && <AlertTriangle className="h-3 w-3" />}
                        Peak {a.truePeakDb > 0 ? `+${a.truePeakDb}` : a.truePeakDb} dB
                      </span>
                      <span>
                        {a.bitrateKbps} kbps · {a.sampleRateHz / 1000} kHz
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-x-5 gap-y-1 font-mono text-[11px] text-[var(--text-muted)]">
                      <span>Sub {a.subBassDb}</span>
                      <span>LMid {a.lowMidDb}</span>
                      <span>Mid {a.midDb}</span>
                      <span>Air {a.highsDb}</span>
                    </div>

                    <p className="leading-relaxed text-[var(--text-secondary)]">
                      {a.mixInsight}
                    </p>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        /* Structured Multi-Column Table View */
        <div className="editorial-card overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[820px]">
            <thead className="border-b border-[var(--border-subtle)] text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
              <tr>
                <th className="p-4">#</th>
                <th className="p-4">Play</th>
                <th className="p-4">Project</th>
                <th className="p-4">Milestone Focus</th>
                <th className="p-4">Duration</th>
                <th className="p-4">LUFS</th>
                <th className="p-4">LRA</th>
                <th className="p-4">True Peak</th>
                <th className="p-4">Spectral Note / Insight</th>
              </tr>
            </thead>
            <tbody>
              {works.map((item) => {
                const playable = toPlayable(item);
                const isCurrent = playable ? currentTrack?.id === playable.id : false;
                const isThisPlaying = isCurrent && isPlaying;
                const a = item.analysis;

                return (
                  <tr
                    key={item.id}
                    className={cn(
                      "border-b border-[var(--border-subtle)] last:border-b-0 align-top",
                      isCurrent && "bg-[#D4AF37]/5"
                    )}
                  >
                    <td className="p-4 font-mono text-[var(--accent-gold)]">{item.number}</td>
                    <td className="p-4">
                      {playable ? (
                        <button
                          type="button"
                          onClick={() => playTrack(playable, playableQueue, "selected-works")}
                          aria-label={
                            isThisPlaying ? `Pause ${item.title}` : `Play ${item.title}`
                          }
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-[#D4AF37] text-[#0A0A0A] hover:bg-[#E8D6AE]"
                        >
                          {isThisPlaying ? (
                            <Pause className="h-3.5 w-3.5" />
                          ) : (
                            <Play className="h-3.5 w-3.5 ml-0.5" />
                          )}
                        </button>
                      ) : (
                        <span className="text-[10px] text-[var(--text-muted)]">Pending</span>
                      )}
                    </td>
                    <td className="p-4">
                      <p className="font-serif-editorial text-lg font-medium leading-tight">
                        {item.title}
                      </p>
                      <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--text-secondary)] max-w-[230px]">
                        {item.note}
                      </p>
                    </td>
                    <td className="p-4 text-[var(--accent-gold)]">{item.subtitle}</td>
                    <td className="p-4 font-mono">
                      {playable ? formatDuration(item.durationSeconds) : "—"}
                    </td>
                    <td className="p-4 font-mono">{a ? `${a.lufs}` : "—"}</td>
                    <td className="p-4 font-mono">{a ? `${a.lra} LU` : "—"}</td>
                    <td
                      className={cn(
                        "p-4 font-mono",
                        a && a.truePeakDb > 0 ? "text-amber-600 dark:text-amber-400 font-semibold" : ""
                      )}
                    >
                      {a ? `${a.truePeakDb > 0 ? `+${a.truePeakDb}` : a.truePeakDb} dB` : "—"}
                    </td>
                    <td className="p-4 text-[11px] leading-relaxed text-[var(--text-secondary)] max-w-[260px]">
                      {a ? a.mixInsight : "Audio file not uploaded yet."}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {portfolioNote && !compact && (
        <p className="max-w-3xl text-xs leading-relaxed text-[var(--text-muted)] pt-2">
          {portfolioNote}
        </p>
      )}
    </div>
  );
}
