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
  showAnalysis = true,
  defaultView = "columns",
}: {
  works: SelectedWorkItem[];
  portfolioNote?: string;
  driveUrl?: string;
  showAnalysis?: boolean;
  defaultView?: "columns" | "table";
}) {
  const { currentTrack, isPlaying, currentTime, duration, playTrack, playQueue, seek } =
    usePlayer();
  const [view, setView] = useState<"columns" | "table">(defaultView);

  const playableQueue = useMemo(
    () =>
      works
        .map(toPlayable)
        .filter((t): t is PlayableTrack => Boolean(t)),
    [works]
  );

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
        <div className="flex flex-wrap items-center gap-3">
          {playableQueue.length > 0 && (
            <Button
              variant="gold"
              size="sm"
              onClick={() => playQueue(playableQueue, 0, "selected-works")}
            >
              <Play className="h-3.5 w-3.5" /> Play All ({playableQueue.length} Uploaded)
            </Button>
          )}
          {driveUrl && (
            <a
              href={driveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-gold)] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent-gold)] hover:bg-[#D4AF37]/10"
            >
              Google Drive Portfolio
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>

        <div className="flex items-center rounded-full border border-[var(--border-subtle)] p-0.5" role="group" aria-label="Portfolio layout toggle">
          <button
            type="button"
            onClick={() => setView("columns")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors",
              view === "columns"
                ? "bg-[#D4AF37]/15 text-[var(--accent-gold)]"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            )}
          >
            <Columns3 className="h-3.5 w-3.5" /> Columns
          </button>
          <button
            type="button"
            onClick={() => setView("table")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors",
              view === "table"
                ? "bg-[#D4AF37]/15 text-[var(--accent-gold)]"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            )}
          >
            <Table2 className="h-3.5 w-3.5" /> Table View
          </button>
        </div>
      </div>

      {portfolioNote && (
        <p className="rounded-xl border border-[var(--border-subtle)] border-l-4 border-l-[#D4AF37] bg-[var(--bg-elevated)] px-5 py-3.5 text-xs leading-relaxed text-[var(--text-secondary)]">
          <strong className="text-[var(--text-primary)]">Portfolio Note:</strong> {portfolioNote}
        </p>
      )}

      {/* Multi-Column Card View */}
      {view === "columns" ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {works.map((item) => {
            const playable = toPlayable(item);
            const isCurrent = playable ? currentTrack?.id === playable.id : false;
            const isThisPlaying = isCurrent && isPlaying;
            const a = item.analysis;

            return (
              <article
                key={item.id}
                className={cn(
                  "editorial-card flex flex-col justify-between p-5 gap-4",
                  isCurrent && "border-[#D4AF37] bg-[#D4AF37]/5"
                )}
              >
                <div className="space-y-3">
                  {/* Column header: index + badge + duration */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#D4AF37]">
                      {item.number}
                    </span>
                    <div className="flex items-center gap-2">
                      {playable ? (
                        <Badge variant="gold">{formatDuration(item.durationSeconds)}</Badge>
                      ) : (
                        <Badge>Audio Pending</Badge>
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-serif-editorial text-2xl font-medium text-[var(--text-primary)]">
                      {item.title}
                    </h3>
                    <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent-gold)]">
                      {item.subtitle}
                    </p>
                  </div>

                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {item.note}
                  </p>

                  {/* Interactive Waveform + Play Button */}
                  {playable ? (
                    <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => playTrack(playable, playableQueue, "selected-works")}
                          aria-label={
                            isThisPlaying ? `Pause ${item.title}` : `Play ${item.title}`
                          }
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#D4AF37] text-[#0A0A0A] hover:bg-[#E8D6AE]"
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
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-[var(--border-subtle)] p-3 text-[11px] text-[var(--text-muted)]">
                      Audio file not uploaded yet — add MP3/WAV to activate playback and FFmpeg analysis.
                    </div>
                  )}
                </div>

                {/* Real FFmpeg Audio Analysis Column Metrics */}
                {showAnalysis && a && (
                  <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-3.5 text-[11px]">
                    <div className="flex items-center justify-between text-[var(--text-muted)] uppercase tracking-[0.12em]">
                      <span className="inline-flex items-center gap-1.5">
                        <Activity className="h-3.5 w-3.5 text-[#D4AF37]" />
                        Measured Audio Telemetry
                      </span>
                      <span className="font-mono">
                        {a.bitrateKbps} kbps · {a.sampleRateHz / 1000} kHz
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 font-mono text-center">
                      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-1.5">
                        <p className="text-[9px] uppercase text-[var(--text-muted)]">Loudness</p>
                        <p className="font-medium text-[var(--text-primary)]">{a.lufs} LUFS</p>
                      </div>
                      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-1.5">
                        <p className="text-[9px] uppercase text-[var(--text-muted)]">Dynamics</p>
                        <p className="font-medium text-[var(--text-primary)]">{a.lra} LU</p>
                      </div>
                      <div
                        className={cn(
                          "rounded-xl border py-1.5",
                          a.truePeakDb > 0
                            ? "border-amber-500/60 bg-amber-500/10"
                            : "border-[var(--border-subtle)] bg-[var(--bg-subtle)]"
                        )}
                      >
                        <p className="text-[9px] uppercase text-[var(--text-muted)]">True Peak</p>
                        <p
                          className={cn(
                            "font-medium inline-flex items-center gap-0.5",
                            a.truePeakDb > 0 ? "text-amber-400" : "text-[var(--text-primary)]"
                          )}
                        >
                          {a.truePeakDb > 0 && <AlertTriangle className="h-2.5 w-2.5" />}
                          {a.truePeakDb > 0 ? `+${a.truePeakDb}` : a.truePeakDb} dB
                        </p>
                      </div>
                    </div>

                    {/* 4-Band Mean Spectral Readout */}
                    <div className="grid grid-cols-4 gap-1 text-center font-mono text-[10px]">
                      <div className="text-[var(--text-muted)]">
                        Sub <span className="block text-[var(--text-primary)]">{a.subBassDb}</span>
                      </div>
                      <div className="text-[var(--text-muted)]">
                        LMid <span className="block text-[var(--text-primary)]">{a.lowMidDb}</span>
                      </div>
                      <div className="text-[var(--text-muted)]">
                        Mid <span className="block text-[var(--text-primary)]">{a.midDb}</span>
                      </div>
                      <div className="text-[var(--text-muted)]">
                        Air <span className="block text-[var(--text-primary)]">{a.highsDb}</span>
                      </div>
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
                <th className="p-3.5">#</th>
                <th className="p-3.5">Play</th>
                <th className="p-3.5">Project</th>
                <th className="p-3.5">Milestone Focus</th>
                <th className="p-3.5">Duration</th>
                <th className="p-3.5">LUFS</th>
                <th className="p-3.5">LRA</th>
                <th className="p-3.5">True Peak</th>
                <th className="p-3.5">Spectral Note / Insight</th>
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
                      "border-b border-[var(--border-subtle)] align-top",
                      isCurrent && "bg-[#D4AF37]/5"
                    )}
                  >
                    <td className="p-3.5 font-mono text-[#D4AF37]">{item.number}</td>
                    <td className="p-3.5">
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
                    <td className="p-3.5">
                      <p className="font-serif-editorial text-lg font-medium leading-tight">
                        {item.title}
                      </p>
                      <p className="mt-1 text-[11px] text-[var(--text-secondary)] max-w-[230px]">
                        {item.note}
                      </p>
                    </td>
                    <td className="p-3.5 text-[var(--accent-gold)]">{item.subtitle}</td>
                    <td className="p-3.5 font-mono">
                      {playable ? formatDuration(item.durationSeconds) : "—"}
                    </td>
                    <td className="p-3.5 font-mono">{a ? `${a.lufs}` : "—"}</td>
                    <td className="p-3.5 font-mono">{a ? `${a.lra} LU` : "—"}</td>
                    <td
                      className={cn(
                        "p-3.5 font-mono",
                        a && a.truePeakDb > 0 ? "text-amber-400 font-semibold" : ""
                      )}
                    >
                      {a ? `${a.truePeakDb > 0 ? `+${a.truePeakDb}` : a.truePeakDb} dB` : "—"}
                    </td>
                    <td className="p-3.5 text-[11px] leading-relaxed text-[var(--text-secondary)] max-w-[260px]">
                      {a ? a.mixInsight : "Audio file not uploaded yet."}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
