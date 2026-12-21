"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePlayer, type VisualizerMode } from "@/components/audio/player-context";
import { useTheme } from "@/components/providers/theme-provider";
import { cn } from "@/lib/utils";
import { Activity, CircleDot, Maximize2, Minimize2, Sparkles, Sliders } from "lucide-react";

const MODES: Array<{ id: VisualizerMode; label: string }> = [
  { id: "bars", label: "Spectrum Bars" },
  { id: "circular", label: "Circular" },
  { id: "oscilloscope", label: "Oscilloscope" },
  { id: "particles", label: "Ambient Particles" },
  { id: "goldline", label: "Gold Line" },
];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

export function AudioVisualizer({
  className,
  height = 220,
  showControls = true,
}: {
  className?: string;
  height?: number;
  showControls?: boolean;
}) {
  const {
    analyserNode,
    isPlaying,
    visualizerMode,
    visualizerIntensity,
    visualizerSupported,
    setVisualizerMode,
    setVisualizerIntensity,
  } = usePlayer();
  const { theme } = useTheme();

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const [isVisible, setIsVisible] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    queueMicrotask(() => setReducedMotion(mq.matches));
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      (entries) => {
        setIsVisible(entries[0]?.isIntersecting ?? true);
      },
      { threshold: 0.05 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(document.fullscreenElement === wrapperRef.current);
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleFullscreen = () => {
    const el = wrapperRef.current;
    if (!el) return;
    if (document.fullscreenElement === el) {
      document.exitFullscreen().catch(() => {});
    } else {
      el.requestFullscreen?.().catch(() => {});
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(300, Math.floor(rect.width * dpr));
      canvas.height = Math.max(120, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const freqData = analyserNode ? new Uint8Array(analyserNode.frequencyBinCount) : new Uint8Array(64);
    const timeData = analyserNode ? new Uint8Array(analyserNode.fftSize) : new Uint8Array(128);

    if (particlesRef.current.length === 0) {
      particlesRef.current = Array.from({ length: 48 }, () => ({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.002,
        vy: (Math.random() - 0.5) * 0.002,
        radius: 1 + Math.random() * 2.2,
      }));
    }

    let rafId = 0;

    const drawFrame = () => {
      const w = canvas.getBoundingClientRect().width || 600;
      const h = canvas.getBoundingClientRect().height || height;
      ctx.clearRect(0, 0, w, h);

      const primaryGold = theme === "dark" ? "#D4AF37" : "#9E7D1D";
      const softGold = theme === "dark" ? "#E8D6AE" : "#5C4610";
      const hairColor = theme === "dark" ? "rgba(232,214,174,0.14)" : "rgba(10,10,10,0.12)";

      if (analyserNode && isPlaying) {
        analyserNode.getByteFrequencyData(freqData);
        analyserNode.getByteTimeDomainData(timeData);
      } else {
        freqData.fill(0);
        timeData.fill(128);
      }

      const intensity = visualizerIntensity;

      // Subtle studio baseline axis
      ctx.strokeStyle = hairColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();

      if (visualizerMode === "bars") {
        const count = 48;
        const step = Math.max(1, Math.floor(freqData.length / count));
        const barWidth = Math.max(2, (w / count) * 0.58);
        const gap = w / count;

        for (let i = 0; i < count; i++) {
          const val = (freqData[i * step] || 0) / 255;
          const barH = Math.max(2, val * (h * 0.85) * intensity);
          const x = i * gap + (gap - barWidth) / 2;
          const y = h - barH;
          const grad = ctx.createLinearGradient(0, y, 0, h);
          grad.addColorStop(0, softGold);
          grad.addColorStop(1, primaryGold);
          ctx.fillStyle = grad;
          ctx.fillRect(x, y, barWidth, barH);
        }
      } else if (visualizerMode === "circular") {
        const cx = w / 2;
        const cy = h / 2;
        const baseR = Math.min(w, h) * 0.24;
        const points = 64;
        const step = Math.max(1, Math.floor(freqData.length / points));

        ctx.strokeStyle = primaryGold;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx, cy, baseR, 0, Math.PI * 2);
        ctx.stroke();

        for (let i = 0; i < points; i++) {
          const angle = (i / points) * Math.PI * 2 - Math.PI / 2;
          const amp = ((freqData[i * step] || 0) / 255) * baseR * 0.95 * intensity;
          const x1 = cx + Math.cos(angle) * baseR;
          const y1 = cy + Math.sin(angle) * baseR;
          const x2 = cx + Math.cos(angle) * (baseR + amp + 2);
          const y2 = cy + Math.sin(angle) * (baseR + amp + 2);
          ctx.strokeStyle = i % 2 === 0 ? primaryGold : softGold;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
      } else if (visualizerMode === "oscilloscope") {
        ctx.strokeStyle = primaryGold;
        ctx.lineWidth = 2;
        ctx.beginPath();
        const slice = w / timeData.length;
        for (let i = 0; i < timeData.length; i++) {
          const v = ((timeData[i] ?? 128) - 128) / 128;
          const y = h / 2 + v * (h * 0.42) * intensity;
          const x = i * slice;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      } else if (visualizerMode === "particles") {
        let energySum = 0;
        for (let i = 0; i < freqData.length; i++) energySum += freqData[i] || 0;
        const avgEnergy = (energySum / (freqData.length * 255)) * intensity;

        for (let i = 0; i < particlesRef.current.length; i++) {
          const p = particlesRef.current[i];
          if (!p) continue;
          const bin = (freqData[i % freqData.length] || 0) / 255;
          const speedBoost = 1 + avgEnergy * 6;
          p.x += p.vx * speedBoost;
          p.y += p.vy * speedBoost;
          if (p.x < 0) p.x = 1;
          if (p.x > 1) p.x = 0;
          if (p.y < 0) p.y = 1;
          if (p.y > 1) p.y = 0;

          const px = p.x * w;
          const py = p.y * h;
          const r = p.radius * (1 + bin * 2.2 * intensity);
          ctx.fillStyle = i % 3 === 0 ? softGold : primaryGold;
          ctx.globalAlpha = Math.min(1, 0.25 + bin * 0.75);
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      } else {
        // Minimal gold-line visualization
        ctx.strokeStyle = softGold;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        const bins = 40;
        const step = Math.max(1, Math.floor(freqData.length / bins));
        for (let i = 0; i <= bins; i++) {
          const val = ((freqData[Math.min(bins - 1, i) * step] || 0) / 255) * intensity;
          const x = (i / bins) * w;
          const y = h / 2 - val * (h * 0.38) * (i % 2 === 0 ? 1 : -1);
          if (i === 0) ctx.moveTo(x, h / 2);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    };

    const tick = () => {
      drawFrame();
      if (isPlaying && isVisible && !document.hidden && !reducedMotion) {
        rafId = requestAnimationFrame(tick);
      }
    };

    drawFrame();
    if (isPlaying && isVisible && !document.hidden && !reducedMotion) {
      rafId = requestAnimationFrame(tick);
    }

    const onVisChange = () => {
      if (!document.hidden && isPlaying && isVisible && !reducedMotion) {
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(tick);
      }
    };
    document.addEventListener("visibilitychange", onVisChange);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisChange);
    };
  }, [
    analyserNode,
    height,
    isPlaying,
    isVisible,
    reducedMotion,
    theme,
    visualizerIntensity,
    visualizerMode,
  ]);

  return (
    <div
      ref={wrapperRef}
      className={cn(
        "relative rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4",
        isFullscreen && "flex flex-col justify-between rounded-none bg-[#0A0A0A] p-8",
        className
      )}
    >
      {showControls && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Visualizer modes">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setVisualizerMode(m.id)}
                className={cn(
                  "rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors",
                  visualizerMode === m.id
                    ? "border-[#D4AF37] bg-[#D4AF37]/15 text-[var(--accent-gold)]"
                    : "border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                )}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
              <Sliders className="h-3.5 w-3.5" />
              <span>Intensity</span>
              <input
                type="range"
                min={0.3}
                max={1.6}
                step={0.1}
                value={visualizerIntensity}
                onChange={(e) => setVisualizerIntensity(Number(e.target.value))}
                aria-label="Visualizer intensity"
                className="w-20 accent-[#D4AF37]"
              />
            </label>

            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? "Exit fullscreen visualizer" : "Enter fullscreen visualizer"}
              className="rounded-full border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:border-[#D4AF37] hover:text-[var(--accent-gold)]"
            >
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      )}

      <div className={cn("relative w-full", isFullscreen ? "flex-1 min-h-[360px]" : "")} style={!isFullscreen ? { height } : undefined}>
        <canvas ref={canvasRef} className="h-full w-full block" />
        {!visualizerSupported && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[var(--bg-subtle)]/90 text-center p-4">
            <Activity className="h-6 w-6 text-[var(--accent-gold)] mb-2" />
            <p className="text-xs text-[var(--text-secondary)]">
              Real-time Web Audio spectrum analysis is unavailable in this browser context. Audio playback continues normally.
            </p>
          </div>
        )}
        {reducedMotion && (
          <div className="pointer-events-none absolute bottom-2 right-2 flex items-center gap-1.5 rounded-full bg-[var(--bg-primary)]/80 px-3 py-1 text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">
            <Sparkles className="h-3 w-3 text-[var(--accent-gold)]" />
            Reduced Motion Active
          </div>
        )}
        {!isPlaying && visualizerSupported && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-[var(--text-muted)]">
              <CircleDot className="h-3 w-3 text-[var(--accent-gold)]" />
              Play a track to activate live frequency analysis
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
