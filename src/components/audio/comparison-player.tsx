"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, SlidersHorizontal, Volume2 } from "lucide-react";
import type { AudioComparison } from "@/types/database";
import { InteractiveWaveform } from "@/components/audio/waveform";
import { Badge } from "@/components/ui/primitives";
import { cn, formatDuration } from "@/lib/utils";

type ActiveSide = "before" | "after";

export function AudioComparisonPlayer({ comparison }: { comparison: AudioComparison }) {
  const beforeAudioRef = useRef<HTMLAudioElement | null>(null);
  const afterAudioRef = useRef<HTMLAudioElement | null>(null);

  const [activeSide, setActiveSide] = useState<ActiveSide>("after");
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(comparison.duration_seconds || 0);
  const [volume, setVolume] = useState(0.85);
  const [loudnessMatched, setLoudnessMatched] = useState(true);

  const beforeUrl = comparison.before_asset_id
    ? `/api/comparison-stream/${comparison.before_asset_id}`
    : undefined;
  const afterUrl = comparison.after_asset_id
    ? `/api/comparison-stream/${comparison.after_asset_id}`
    : undefined;

  const pauseBoth = useCallback(() => {
    beforeAudioRef.current?.pause();
    afterAudioRef.current?.pause();
    setIsPlaying(false);
  }, []);

  // Compute playback volumes supporting loudness-matched vs original-level comparison
  const applyVolumes = useCallback(
    (baseVol: number, matched: boolean) => {
      const gainDb = matched ? Number(comparison.loudness_match_gain_db || 0) : 0;
      // If After is louder (negative gainDb to attenuate After down to Before), scale linearly
      const linearScale = Math.pow(10, gainDb / 20);
      if (beforeAudioRef.current) {
        beforeAudioRef.current.volume = Math.min(1, Math.max(0, baseVol * (gainDb > 0 ? Math.min(1, 1 / linearScale) : 1)));
      }
      if (afterAudioRef.current) {
        afterAudioRef.current.volume = Math.min(1, Math.max(0, baseVol * (gainDb < 0 ? linearScale : 1)));
      }
    },
    [comparison.loudness_match_gain_db]
  );

  useEffect(() => {
    applyVolumes(volume, loudnessMatched);
  }, [applyVolumes, loudnessMatched, volume]);

  // Listen for pause events from global main music player
  useEffect(() => {
    const onPauseComp = () => pauseBoth();
    window.addEventListener("musicbyfelix:pause-comparison", onPauseComp);
    return () => {
      window.removeEventListener("musicbyfelix:pause-comparison", onPauseComp);
      pauseBoth();
    };
  }, [pauseBoth]);

  const activeAudio = () => (activeSide === "before" ? beforeAudioRef.current : afterAudioRef.current);

  const handleTogglePlay = async () => {
    const current = activeAudio();
    const other = activeSide === "before" ? afterAudioRef.current : beforeAudioRef.current;
    if (!current) return;

    if (isPlaying) {
      pauseBoth();
      return;
    }

    // Pause global music player when comparison becomes active
    window.dispatchEvent(new CustomEvent("musicbyfelix:pause-main-player"));
    other?.pause();
    current.currentTime = currentTime;

    try {
      await current.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  };

  const handleSwitchSide = async (nextSide: ActiveSide) => {
    if (nextSide === activeSide) return;
    const prevEl = activeSide === "before" ? beforeAudioRef.current : afterAudioRef.current;
    const nextEl = nextSide === "before" ? beforeAudioRef.current : afterAudioRef.current;
    const preservedTime = prevEl ? prevEl.currentTime : currentTime;

    prevEl?.pause();
    setActiveSide(nextSide);

    if (nextEl) {
      nextEl.currentTime = preservedTime;
      setCurrentTime(preservedTime);
      if (isPlaying) {
        window.dispatchEvent(new CustomEvent("musicbyfelix:pause-main-player"));
        try {
          await nextEl.play();
        } catch {
          setIsPlaying(false);
        }
      }
    }
  };

  const handleSeek = (seconds: number) => {
    setCurrentTime(seconds);
    if (beforeAudioRef.current) beforeAudioRef.current.currentTime = seconds;
    if (afterAudioRef.current) afterAudioRef.current.currentTime = seconds;
  };

  return (
    <article className="editorial-card p-6 sm:p-8">
      {beforeUrl && (
        <audio
          ref={beforeAudioRef}
          src={beforeUrl}
          preload="metadata"
          crossOrigin="anonymous"
          onLoadedMetadata={(e) => {
            if (e.currentTarget.duration > 0) setDuration(e.currentTarget.duration);
          }}
          onTimeUpdate={(e) => {
            if (activeSide === "before") setCurrentTime(e.currentTarget.currentTime);
          }}
          onEnded={() => setIsPlaying(false)}
        />
      )}
      {afterUrl && (
        <audio
          ref={afterAudioRef}
          src={afterUrl}
          preload="metadata"
          crossOrigin="anonymous"
          onLoadedMetadata={(e) => {
            if (e.currentTarget.duration > 0) setDuration(e.currentTarget.duration);
          }}
          onTimeUpdate={(e) => {
            if (activeSide === "after") setCurrentTime(e.currentTarget.currentTime);
          }}
          onEnded={() => setIsPlaying(false)}
        />
      )}

      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <Badge variant="gold">{comparison.service_category}</Badge>
          <h3 className="mt-2 font-serif-editorial text-2xl font-medium text-[var(--text-primary)]">
            {comparison.title}
          </h3>
          <p className="text-xs uppercase tracking-[0.14em] text-[var(--text-muted)]">
            {comparison.artist_or_project}
          </p>
        </div>

        {/* Loudness Match Toggle */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setLoudnessMatched((v) => !v)}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors",
              loudnessMatched
                ? "border-[#D4AF37] bg-[#D4AF37]/15 text-[var(--accent-gold)]"
                : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
            )}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {loudnessMatched ? "Loudness Matched" : "Original Level"}
          </button>
        </div>
      </div>

      {comparison.description && (
        <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)]">
          {comparison.description}
        </p>
      )}

      {/* A / B Switch & Transport */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleTogglePlay}
            disabled={!beforeUrl && !afterUrl}
            aria-label={isPlaying ? "Pause comparison" : "Play comparison"}
            className="flex h-12 w-12 items-center justify-center rounded-full bg-[#D4AF37] text-[#0A0A0A] hover:bg-[#E8D6AE] disabled:opacity-40"
          >
            {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 ml-0.5" />}
          </button>

          <div
            role="group"
            aria-label="A/B version switch"
            className="inline-flex rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1"
          >
            <button
              type="button"
              onClick={() => handleSwitchSide("before")}
              className={cn(
                "rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] transition-colors",
                activeSide === "before"
                  ? "bg-[var(--text-primary)] text-[var(--bg-primary)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              )}
            >
              A · Before
            </button>
            <button
              type="button"
              onClick={() => handleSwitchSide("after")}
              className={cn(
                "rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] transition-colors",
                activeSide === "after"
                  ? "bg-[#D4AF37] text-[#0A0A0A]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              )}
            >
              B · After
            </button>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <span className="font-mono text-xs text-[var(--text-muted)]">
            {formatDuration(currentTime)} / {formatDuration(duration)}
          </span>
          <div className="flex items-center gap-2">
            <Volume2 className="h-4 w-4 text-[var(--text-secondary)]" />
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              aria-label="Comparison volume"
              className="w-24 accent-[#D4AF37]"
            />
          </div>
        </div>
      </div>

      {/* Synchronized Dual Waveforms */}
      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div
          className={cn(
            "rounded-2xl border p-4 transition-colors",
            activeSide === "before"
              ? "border-[var(--text-primary)] bg-[var(--bg-subtle)]"
              : "border-[var(--border-subtle)] opacity-65"
          )}
        >
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-semibold uppercase tracking-[0.12em] text-[var(--text-primary)]">
              {comparison.before_label}
            </span>
            {comparison.before_lufs !== null && (
              <span className="font-mono text-[11px] text-[var(--text-muted)]">
                {comparison.before_lufs} LUFS
              </span>
            )}
          </div>
          <InteractiveWaveform
            peaks={comparison.before_peaks}
            duration={duration}
            currentTime={currentTime}
            isActive={true}
            height={48}
            onSeek={handleSeek}
          />
        </div>

        <div
          className={cn(
            "rounded-2xl border p-4 transition-colors",
            activeSide === "after"
              ? "border-[#D4AF37] bg-[#D4AF37]/5"
              : "border-[var(--border-subtle)] opacity-65"
          )}
        >
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-semibold uppercase tracking-[0.12em] text-[var(--accent-gold)]">
              {comparison.after_label}
            </span>
            {comparison.after_lufs !== null && (
              <span className="font-mono text-[11px] text-[var(--text-muted)]">
                {comparison.after_lufs} LUFS
              </span>
            )}
          </div>
          <InteractiveWaveform
            peaks={comparison.after_peaks}
            duration={duration}
            currentTime={currentTime}
            isActive={true}
            height={48}
            onSeek={handleSeek}
          />
        </div>
      </div>
    </article>
  );
}
