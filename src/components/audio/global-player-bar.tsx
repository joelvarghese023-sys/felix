"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ChevronUp,
  Heart,
  ListMusic,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Trash2,
  Volume2,
  VolumeX,
  X,
  ArrowUp,
  ArrowDown,
  Disc3,
} from "lucide-react";
import { usePlayer } from "@/components/audio/player-context";
import { InteractiveWaveform } from "@/components/audio/waveform";
import { AudioVisualizer } from "@/components/audio/visualizer-canvas";
import { cn, formatDuration } from "@/lib/utils";

export function GlobalPlayerBar() {
  const {
    currentTrack,
    queue,
    currentIndex,
    isPlaying,
    isBuffering,
    error,
    currentTime,
    duration,
    volume,
    isMuted,
    shuffle,
    repeatMode,
    presentation,
    favouriteTrackIds,
    playTrack,
    togglePlay,
    nextTrack,
    previousTrack,
    seek,
    removeFromQueue,
    reorderQueue,
    clearQueue,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeatMode,
    setPresentation,
    toggleFavourite,
  } = usePlayer();

  const [queueOpen, setQueueOpen] = useState(false);

  if (!currentTrack) return null;

  const isFav = favouriteTrackIds.has(currentTrack.id);
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  if (presentation === "mini") {
    return (
      <div
        role="region"
        aria-label="Mini audio player"
        className="glass-surface fixed bottom-4 right-4 z-50 flex items-center gap-3 rounded-2xl border border-[var(--border-gold)] px-3.5 py-2.5 shadow-2xl"
      >
        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPlaying ? "Pause" : "Play"}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-[#D4AF37] text-[#0A0A0A] hover:bg-[#E8D6AE]"
        >
          {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
        </button>
        <div className="min-w-0 max-w-[160px]">
          <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
            {currentTrack.title}
          </p>
          <p className="truncate text-[11px] text-[var(--text-muted)]">
            {formatDuration(currentTime)} / {formatDuration(duration)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setPresentation("bar")}
          aria-label="Restore full player bar"
          className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--accent-gold)]"
        >
          <ChevronUp className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <>
      {/* Expandable Full-Screen Studio Player */}
      {presentation === "expanded" && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Expanded studio audio player"
          className="fixed inset-0 z-[70] flex flex-col bg-[#0A0A0A]/98 text-[#F7F5EF] backdrop-blur-xl overflow-y-auto"
        >
          <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
            <div className="flex items-center gap-3">
              <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
                Now Playing · Studio Stream
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQueueOpen((q) => !q)}
                className="rounded-full border border-white/15 px-3.5 py-1.5 text-[11px] uppercase tracking-[0.14em] hover:border-[#D4AF37]"
              >
                Queue ({queue.length})
              </button>
              <button
                type="button"
                onClick={() => setPresentation("bar")}
                aria-label="Minimize player"
                className="rounded-full border border-white/15 p-2 hover:border-[#D4AF37]"
              >
                <Minimize2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-8 px-6 py-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5 flex flex-col items-center">
              <div className="relative aspect-square w-full max-w-sm overflow-hidden rounded-3xl border border-[#D4AF37]/30 bg-[#191919] shadow-2xl">
                {currentTrack.artworkUrl ? (
                  <img
                    src={currentTrack.artworkUrl}
                    alt={`${currentTrack.title} cover artwork`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <Disc3 className="h-20 w-20 text-[#D4AF37]/40" />
                  </div>
                )}
              </div>
              <div className="mt-6 text-center">
                <Link
                  href={`/tracks/${currentTrack.slug}`}
                  onClick={() => setPresentation("bar")}
                  className="font-serif-editorial text-3xl font-medium tracking-wide text-white hover:text-[#E8D6AE]"
                >
                  {currentTrack.title}
                </Link>
                <p className="mt-1 text-sm uppercase tracking-[0.16em] text-[#D4AF37]">
                  {currentTrack.artistName}
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 flex flex-col gap-6">
              <AudioVisualizer height={240} />

              <div className="rounded-2xl border border-white/10 bg-[#141414] p-5">
                <InteractiveWaveform
                  peaks={currentTrack.waveformPeaks}
                  audioUrl={currentTrack.streamUrl}
                  duration={duration || currentTrack.durationSeconds}
                  currentTime={currentTime}
                  isActive={true}
                  height={64}
                  onSeek={seek}
                />
                <div className="mt-3 flex items-center justify-between text-xs font-mono text-[#8C8678]">
                  <span>{formatDuration(currentTime)}</span>
                  <span>{formatDuration(duration)}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-5">
                <button
                  type="button"
                  onClick={toggleShuffle}
                  aria-label="Toggle shuffle"
                  className={cn(
                    "p-2 transition-colors",
                    shuffle ? "text-[#D4AF37]" : "text-white/60 hover:text-white"
                  )}
                >
                  <Shuffle className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={previousTrack}
                  aria-label="Previous track"
                  className="p-2 text-white hover:text-[#D4AF37]"
                >
                  <SkipBack className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={isPlaying ? "Pause" : "Play"}
                  className="flex h-14 w-14 items-center justify-center rounded-full bg-[#D4AF37] text-[#0A0A0A] hover:bg-[#E8D6AE]"
                >
                  {isPlaying ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6 ml-0.5" />}
                </button>
                <button
                  type="button"
                  onClick={nextTrack}
                  aria-label="Next track"
                  className="p-2 text-white hover:text-[#D4AF37]"
                >
                  <SkipForward className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={cycleRepeatMode}
                  aria-label={`Repeat mode: ${repeatMode}`}
                  className={cn(
                    "p-2 transition-colors",
                    repeatMode !== "off" ? "text-[#D4AF37]" : "text-white/60 hover:text-white"
                  )}
                >
                  {repeatMode === "track" ? (
                    <Repeat1 className="h-4 w-4" />
                  ) : (
                    <Repeat className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Queue Drawer */}
      {queueOpen && (
        <aside
          aria-label="Playback queue"
          className="glass-surface fixed bottom-[78px] right-4 z-[75] max-h-[65vh] w-[calc(100vw-2rem)] max-w-md overflow-y-auto rounded-2xl border border-[var(--border-gold)] p-4 shadow-2xl"
        >
          <div className="mb-3 flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent-gold)]">
              Playback Queue ({queue.length})
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={clearQueue}
                className="text-[11px] uppercase tracking-[0.1em] text-[var(--text-muted)] hover:text-red-400"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => setQueueOpen(false)}
                aria-label="Close queue"
                className="p-1 text-[var(--text-secondary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <ul className="space-y-1.5">
            {queue.map((item, idx) => (
              <li
                key={`${item.id}-${idx}`}
                className={cn(
                  "flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs",
                  idx === currentIndex
                    ? "border-[#D4AF37]/60 bg-[#D4AF37]/10"
                    : "border-transparent hover:border-[var(--border-subtle)]"
                )}
              >
                <button
                  type="button"
                  onClick={() => playTrack(item, queue)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate font-medium text-[var(--text-primary)]">{item.title}</p>
                  <p className="truncate text-[11px] text-[var(--text-muted)]">
                    {item.artistName} · {formatDuration(item.durationSeconds)}
                  </p>
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => reorderQueue(idx, idx - 1)}
                    aria-label="Move track up"
                    className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === queue.length - 1}
                    onClick={() => reorderQueue(idx, idx + 1)}
                    aria-label="Move track down"
                    className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeFromQueue(idx)}
                    aria-label="Remove from queue"
                    className="p-1 text-[var(--text-muted)] hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </aside>
      )}

      {/* Persistent Global Bottom Bar */}
      <footer
        role="region"
        aria-label="Persistent music player"
        className="glass-surface fixed bottom-0 left-0 right-0 z-50 border-t border-[var(--border-gold)]"
      >
        {/* Top ultra-slim clickable progress scrubber */}
        <div
          role="slider"
          aria-label="Seek track position"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          aria-valuenow={Math.round(currentTime)}
          tabIndex={0}
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            seek(ratio * duration);
          }}
          className="h-1.5 w-full cursor-pointer bg-[var(--border-subtle)]"
        >
          <div
            className="h-full rounded-r-full bg-[#D4AF37] transition-[width] duration-150"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2.5 sm:px-6">
          {/* Left: Track Info */}
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
              {currentTrack.artworkUrl ? (
                <img
                  src={currentTrack.artworkUrl}
                  alt={currentTrack.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <Disc3 className="h-5 w-5 text-[var(--accent-gold)]" />
                </div>
              )}
            </div>
            <div className="min-w-0">
              <Link
                href={`/tracks/${currentTrack.slug}`}
                className="block truncate text-sm font-medium text-[var(--text-primary)] hover:text-[var(--accent-gold)]"
              >
                {currentTrack.title}
              </Link>
              <p className="truncate text-xs text-[var(--text-muted)]">
                {error ? (
                  <span className="text-red-400">{error}</span>
                ) : isBuffering ? (
                  "Buffering stream..."
                ) : (
                  currentTrack.artistName
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => toggleFavourite(currentTrack.id)}
              aria-label={isFav ? "Remove from favourites" : "Save to favourites"}
              className="hidden sm:inline-flex p-1.5 text-[var(--text-secondary)] hover:text-[var(--accent-gold)]"
            >
              <Heart className={cn("h-4 w-4", isFav && "fill-[var(--accent-gold)] text-[var(--accent-gold)]")} />
            </button>
          </div>

          {/* Center: Transport Controls */}
          <div className="flex items-center gap-2 sm:gap-4">
            <button
              type="button"
              onClick={toggleShuffle}
              aria-label="Toggle shuffle"
              className={cn(
                "hidden md:inline-flex p-1.5",
                shuffle ? "text-[var(--accent-gold)]" : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              )}
            >
              <Shuffle className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={previousTrack}
              aria-label="Previous track"
              className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <SkipBack className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? "Pause playback" : "Start playback"}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#D4AF37] text-[#0A0A0A] hover:bg-[#E8D6AE]"
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
            </button>
            <button
              type="button"
              onClick={nextTrack}
              aria-label="Next track"
              className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <SkipForward className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={cycleRepeatMode}
              aria-label={`Repeat mode: ${repeatMode}`}
              className={cn(
                "hidden md:inline-flex p-1.5",
                repeatMode !== "off"
                  ? "text-[var(--accent-gold)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              )}
            >
              {repeatMode === "track" ? (
                <Repeat1 className="h-3.5 w-3.5" />
              ) : (
                <Repeat className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          {/* Right: Time, Volume, Queue, Expand, Mini */}
          <div className="flex flex-1 items-center justify-end gap-2 sm:gap-3">
            <span className="hidden lg:inline-block font-mono text-[11px] text-[var(--text-muted)]">
              {formatDuration(currentTime)} / {formatDuration(duration)}
            </span>

            <div className="hidden md:flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? "Unmute" : "Mute"}
                className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={isMuted ? 0 : volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                aria-label="Volume control"
                className="w-20 accent-[#D4AF37]"
              />
            </div>

            <button
              type="button"
              onClick={() => setQueueOpen((q) => !q)}
              aria-label="Toggle playback queue"
              className={cn(
                "p-1.5",
                queueOpen ? "text-[var(--accent-gold)]" : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              )}
            >
              <ListMusic className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setPresentation("expanded")}
              aria-label="Expand fullscreen visualizer player"
              className="hidden sm:inline-flex p-1.5 text-[var(--text-secondary)] hover:text-[var(--accent-gold)]"
            >
              <Maximize2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setPresentation("mini")}
              aria-label="Collapse to mini player"
              className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>
        </div>
      </footer>
    </>
  );
}
