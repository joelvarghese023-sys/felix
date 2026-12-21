"use client";

import React, { useEffect, useRef, useState } from "react";
import WaveSurfer from "wavesurfer.js";
import { useTheme } from "@/components/providers/theme-provider";
import { Skeleton } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

interface WaveformProps {
  peaks?: number[] | null;
  audioUrl?: string;
  duration: number;
  currentTime: number;
  isActive?: boolean;
  height?: number;
  onSeek?: (seconds: number) => void;
  className?: string;
}

export function InteractiveWaveform({
  peaks,
  audioUrl,
  duration,
  currentTime,
  isActive = false,
  height = 56,
  onSeek,
  className,
}: WaveformProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const wsRef = useRef<WaveSurfer | null>(null);
  const [isReady, setIsReady] = useState(false);
  const { theme } = useTheme();

  const onSeekRef = useRef(onSeek);
  useEffect(() => {
    onSeekRef.current = onSeek;
  }, [onSeek]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    queueMicrotask(() => setIsReady(false));
    const waveColor =
      theme === "dark" ? "rgba(232, 214, 174, 0.28)" : "rgba(25, 25, 25, 0.2)";
    const progressColor = theme === "dark" ? "#D4AF37" : "#9E7D1D";
    const cursorColor = theme === "dark" ? "#E8D6AE" : "#0A0A0A";

    // Generate deterministic minimalist peaks if precomputed peaks were not yet provided
    // so we NEVER force the browser to download/decode multi-hundred-MB WAV/FLAC files just to draw a waveform.
    const safePeaks =
      peaks && peaks.length > 0
        ? [peaks]
        : [
            Array.from({ length: 160 }, (_, idx) => {
              const s = Math.sin(idx * 0.24) * 0.45 + Math.cos(idx * 0.11) * 0.35;
              return Math.min(0.95, Math.max(0.12, Math.abs(s) + 0.15));
            }),
          ];

    const ws = WaveSurfer.create({
      container: el,
      height,
      waveColor,
      progressColor,
      cursorColor,
      cursorWidth: 1,
      barWidth: 2,
      barGap: 2,
      barRadius: 2,
      normalize: true,
      interact: Boolean(onSeekRef.current),
      peaks: safePeaks,
      duration: Math.max(1, duration || 180),
      url: undefined,
    });

    ws.on("ready", () => {
      setIsReady(true);
    });

    ws.on("interaction", (newTime: number) => {
      if (onSeekRef.current) {
        onSeekRef.current(newTime);
      }
    });

    // If peaks were passed directly, mark ready right away
    if (safePeaks.length > 0) {
      queueMicrotask(() => setIsReady(true));
    }

    wsRef.current = ws;

    return () => {
      ws.destroy();
      wsRef.current = null;
    };
  }, [audioUrl, duration, height, peaks, theme]);

  // Sync visual cursor progress with central audio playback time
  useEffect(() => {
    const ws = wsRef.current;
    if (!ws || !duration || duration <= 0) return;
    if (!isActive) {
      ws.setTime(0);
      return;
    }
    const clamped = Math.max(0, Math.min(currentTime, duration));
    ws.setTime(clamped);
  }, [currentTime, duration, isActive]);

  return (
    <div
      className={cn("relative w-full select-none", className)}
      style={{ minHeight: height }}
    >
      {!isReady && (
        <Skeleton className="absolute inset-0 w-full rounded-lg" />
      )}
      <div
        ref={containerRef}
        aria-label="Interactive audio waveform"
        role={onSeek ? "slider" : "img"}
        aria-valuemin={0}
        aria-valuemax={Math.round(duration || 0)}
        aria-valuenow={Math.round(isActive ? currentTime : 0)}
        tabIndex={onSeek ? 0 : undefined}
        onKeyDown={(e) => {
          if (!onSeek || !duration) return;
          if (e.key === "ArrowRight") {
            e.preventDefault();
            onSeek(Math.min(duration, currentTime + 5));
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            onSeek(Math.max(0, currentTime - 5));
          }
        }}
        className={cn(
          "w-full transition-opacity duration-200",
          onSeek ? "cursor-pointer" : "cursor-default",
          isReady ? "opacity-100" : "opacity-0"
        )}
      />
    </div>
  );
}
