"use client";

import React from "react";
import { Disc3, Heart, Play, Share2, Shuffle } from "lucide-react";
import { usePlayer } from "@/components/audio/player-context";
import { TrackCard } from "@/components/music/track-card";
import { useToast } from "@/components/ui/toast";
import { Badge, Button } from "@/components/ui/primitives";
import { cn, formatDuration, formatReleaseDate } from "@/lib/utils";
import type { Album, PlayableTrack } from "@/types/database";

export function AlbumDetailClient({
  album,
  tracks,
  initialFavourited,
}: {
  album: Album;
  tracks: PlayableTrack[];
  initialFavourited: boolean;
}) {
  const { playQueue } = usePlayer();
  const { notify } = useToast();
  const [favourited, setFavourited] = React.useState(initialFavourited);

  const totalDuration = tracks.reduce((sum, t) => sum + t.durationSeconds, 0);

  const handleShufflePlay = () => {
    if (tracks.length === 0) return;
    const shuffled = [...tracks].sort(() => Math.random() - 0.5);
    playQueue(shuffled, 0, `album-${album.slug}`);
  };

  const handleToggleFav = async () => {
    const res = await fetch("/api/listener/favourites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "album", targetId: album.id }),
    });
    if (res.status === 401) {
      notify({
        title: "Sign in required",
        description: "Sign in as a listener to save favourite albums.",
        type: "info",
      });
      return;
    }
    const data = await res.json();
    if (res.ok) {
      setFavourited(Boolean(data.favourited));
      notify({
        title: data.favourited ? "Album saved to favourites" : "Removed from favourites",
        type: "success",
      });
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      notify({ title: "Release link copied", type: "success" });
    } catch {
      notify({ title: "Copy link", description: window.location.href, type: "info" });
    }
  };

  return (
    <div className="space-y-12">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-4">
          <div className="aspect-square overflow-hidden rounded-3xl border border-[var(--border-gold)] bg-[var(--bg-elevated)] shadow-2xl">
            {album.cover_image_url ? (
              <img
                src={album.cover_image_url}
                alt={album.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-[#141414]">
                <Disc3 className="h-16 w-16 text-[#D4AF37]/40" />
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-8 space-y-5">
          <Badge variant="gold">{album.release_type}</Badge>
          <h1 className="font-serif-editorial text-4xl font-medium sm:text-6xl">
            {album.title}
          </h1>
          <p className="text-xs uppercase tracking-[0.18em] text-[var(--text-secondary)]">
            {album.artist_name} · {formatReleaseDate(album.release_date)} · {tracks.length} tracks ·{" "}
            {formatDuration(totalDuration)}
          </p>
          {album.description && (
            <p className="max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
              {album.description}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button
              variant="gold"
              size="lg"
              disabled={tracks.length === 0}
              onClick={() => playQueue(tracks, 0, `album-${album.slug}`)}
            >
              <Play className="h-4 w-4" /> Play All
            </Button>
            <Button
              variant="outline"
              size="lg"
              disabled={tracks.length === 0}
              onClick={handleShufflePlay}
            >
              <Shuffle className="h-4 w-4" /> Shuffle
            </Button>
            <Button variant="subtle" size="icon" aria-label="Favourite album" onClick={handleToggleFav}>
              <Heart className={cn("h-4 w-4", favourited && "fill-[#D4AF37] text-[#D4AF37]")} />
            </Button>
            <Button variant="subtle" size="icon" aria-label="Share album" onClick={handleShare}>
              <Share2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      <div className="space-y-3 border-t border-[var(--border-subtle)] pt-8">
        <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent-gold)] mb-4">
          Track Listing
        </h2>
        {tracks.map((track) => (
          <TrackCard
            key={track.id}
            track={track}
            queue={tracks}
            view="list"
            sourceContext={`album-${album.slug}`}
          />
        ))}
      </div>
    </div>
  );
}
