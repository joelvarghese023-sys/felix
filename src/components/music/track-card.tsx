"use client";

import React from "react";
import Link from "next/link";
import {
  Disc3,
  Heart,
  ListPlus,
  MoreHorizontal,
  Pause,
  Play,
  Share2,
} from "lucide-react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { usePlayer } from "@/components/audio/player-context";
import { useToast } from "@/components/ui/toast";
import { cn, formatDuration, formatReleaseDate } from "@/lib/utils";
import type { PlayableTrack } from "@/types/database";

export function TrackCard({
  track,
  queue,
  view = "grid",
  sourceContext = "catalogue",
}: {
  track: PlayableTrack;
  queue: PlayableTrack[];
  view?: "grid" | "list";
  sourceContext?: string;
}) {
  const {
    currentTrack,
    isPlaying,
    playTrack,
    addToQueue,
    playNext,
    toggleFavourite,
    favouriteTrackIds,
  } = usePlayer();
  const { notify } = useToast();

  const isCurrent = currentTrack?.id === track.id;
  const isThisPlaying = isCurrent && isPlaying;
  const isFav = favouriteTrackIds.has(track.id);

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/tracks/${track.slug}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      notify({ title: "Track link copied", description: shareUrl, type: "success" });
    } catch {
      notify({ title: "Share URL", description: shareUrl, type: "info" });
    }
  };

  if (view === "list") {
    return (
      <div
        className={cn(
          "editorial-card flex items-center justify-between gap-4 px-4 py-3 transition-colors",
          isCurrent && "border-[#D4AF37]/60 bg-[#D4AF37]/5"
        )}
      >
        <div className="flex min-w-0 flex-1 items-center gap-3.5">
          <button
            type="button"
            onClick={() => playTrack(track, queue, sourceContext)}
            aria-label={isThisPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border-gold)] bg-[var(--bg-subtle)] text-[var(--accent-gold)] hover:bg-[#D4AF37] hover:text-[#0A0A0A]"
          >
            {isThisPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
          </button>

          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
            {track.artworkUrl ? (
              <img
                src={track.artworkUrl}
                alt={`${track.title} artwork`}
                loading="lazy"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <Disc3 className="h-4 w-4 text-[var(--accent-gold)]/60" />
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <Link
              href={`/tracks/${track.slug}`}
              className="block truncate text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent-gold)]"
            >
              {track.title}
            </Link>
            <p className="truncate text-xs text-[var(--text-muted)]">
              {track.artistName}
              {track.primaryGenre ? ` · ${track.primaryGenre}` : ""}
            </p>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-6 text-xs text-[var(--text-muted)]">
          <span>{formatReleaseDate(track.releaseDate)}</span>
          <span className="font-mono">{formatDuration(track.durationSeconds)}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => toggleFavourite(track.id)}
            aria-label={isFav ? "Remove from favourites" : "Add to favourites"}
            className="p-2 text-[var(--text-secondary)] hover:text-[var(--accent-gold)]"
          >
            <Heart className={cn("h-4 w-4", isFav && "fill-[var(--accent-gold)] text-[var(--accent-gold)]")} />
          </button>
          <button
            type="button"
            onClick={handleShare}
            aria-label={`Share ${track.title}`}
            className="p-2 text-[var(--text-secondary)] hover:text-[var(--accent-gold)]"
          >
            <Share2 className="h-4 w-4" />
          </button>
          <TrackActionMenu
            track={track}
            onAddToQueue={() => addToQueue(track)}
            onPlayNext={() => playNext(track)}
            onShare={handleShare}
          />
        </div>
      </div>
    );
  }

  return (
    <article
      className={cn(
        "editorial-card group flex flex-col justify-between overflow-hidden",
        isCurrent && "border-[#D4AF37]"
      )}
    >
      <div>
        <div className="relative aspect-square overflow-hidden bg-[var(--bg-subtle)]">
          {track.artworkUrl ? (
            <img
              src={track.artworkUrl}
              alt={`${track.title} cover artwork`}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#191919] to-[#0A0A0A] p-6 text-center">
              <Disc3 className="h-12 w-12 text-[#D4AF37]/40 mb-3" />
              <span className="font-serif-editorial text-sm tracking-widest text-[#E8D6AE]/60 uppercase">
                musicbyfelix
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={() => playTrack(track, queue, sourceContext)}
            aria-label={isThisPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
            className="absolute bottom-3 right-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#D4AF37] text-[#0A0A0A] shadow-lg transition-transform hover:scale-105 hover:bg-[#E8D6AE]"
          >
            {isThisPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
          </button>
        </div>

        <div className="p-4">
          <div className="flex items-start justify-between gap-2">
            <Link
              href={`/tracks/${track.slug}`}
              className="font-serif-editorial text-xl font-medium leading-tight text-[var(--text-primary)] hover:text-[var(--accent-gold)] line-clamp-1"
            >
              {track.title}
            </Link>
            <TrackActionMenu
              track={track}
              onAddToQueue={() => addToQueue(track)}
              onPlayNext={() => playNext(track)}
              onShare={handleShare}
            />
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)] truncate">{track.artistName}</p>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-4 py-2.5 text-[11px] text-[var(--text-muted)]">
        <span className="truncate">{track.primaryGenre || "Original"}</span>
        <div className="flex items-center gap-2.5 shrink-0">
          <span className="font-mono">{formatDuration(track.durationSeconds)}</span>
          <button
            type="button"
            onClick={() => toggleFavourite(track.id)}
            aria-label={isFav ? "Remove from favourites" : "Save to favourites"}
            className="hover:text-[var(--accent-gold)]"
          >
            <Heart className={cn("h-3.5 w-3.5", isFav && "fill-[var(--accent-gold)] text-[var(--accent-gold)]")} />
          </button>
        </div>
      </div>
    </article>
  );
}

function TrackActionMenu({
  track,
  onAddToQueue,
  onPlayNext,
  onShare,
}: {
  track: PlayableTrack;
  onAddToQueue: () => void;
  onPlayNext: () => void;
  onShare: () => void;
}) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={`More actions for ${track.title}`}
          className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className="z-50 min-w-[180px] rounded-xl border border-[var(--border-gold)] bg-[var(--bg-elevated)] p-1.5 shadow-2xl"
        >
          <DropdownMenu.Item
            onSelect={onPlayNext}
            className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-xs text-[var(--text-primary)] outline-none hover:bg-[#D4AF37]/15"
          >
            <ListPlus className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
            Play Next
          </DropdownMenu.Item>
          <DropdownMenu.Item
            onSelect={onAddToQueue}
            className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-xs text-[var(--text-primary)] outline-none hover:bg-[#D4AF37]/15"
          >
            <ListPlus className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
            Add to Queue
          </DropdownMenu.Item>
          <DropdownMenu.Item
            onSelect={onShare}
            className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-xs text-[var(--text-primary)] outline-none hover:bg-[#D4AF37]/15"
          >
            <Share2 className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
            Copy Share Link
          </DropdownMenu.Item>
          <DropdownMenu.Separator className="my-1 h-px bg-[var(--border-subtle)]" />
          <DropdownMenu.Item asChild>
            <Link
              href={`/tracks/${track.slug}`}
              className="flex cursor-pointer items-center rounded-lg px-3 py-2 text-xs text-[var(--accent-gold)] outline-none hover:bg-[#D4AF37]/15"
            >
              View Track Details & Credits
            </Link>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
