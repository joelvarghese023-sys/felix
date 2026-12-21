"use client";

import React from "react";
import { ListMusic, Play, Share2, Shuffle } from "lucide-react";
import { usePlayer } from "@/components/audio/player-context";
import { TrackCard } from "@/components/music/track-card";
import { useToast } from "@/components/ui/toast";
import { Badge, Button, EmptyState } from "@/components/ui/primitives";
import type { PlayableTrack, Playlist } from "@/types/database";

export function PlaylistDetailClient({
  playlist,
  tracks,
}: {
  playlist: Playlist;
  tracks: PlayableTrack[];
}) {
  const { playQueue } = usePlayer();
  const { notify } = useToast();

  return (
    <div className="space-y-10">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-4">
          <div className="aspect-square overflow-hidden rounded-3xl border border-[var(--border-gold)] bg-[#141414]">
            {playlist.cover_image_url ? (
              <img
                src={playlist.cover_image_url}
                alt={playlist.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <ListMusic className="h-16 w-16 text-[#D4AF37]/40" />
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-8 space-y-4">
          <Badge variant={playlist.is_editorial ? "gold" : "default"}>
            {playlist.is_editorial ? "Editorial Playlist" : "Public Playlist"}
          </Badge>
          <h1 className="font-serif-editorial text-4xl font-medium sm:text-5xl">
            {playlist.title}
          </h1>
          {playlist.description && (
            <p className="max-w-2xl text-sm text-[var(--text-secondary)]">
              {playlist.description}
            </p>
          )}
          <div className="flex flex-wrap gap-3 pt-2">
            <Button
              variant="gold"
              disabled={tracks.length === 0}
              onClick={() => playQueue(tracks, 0, `playlist-${playlist.slug}`)}
            >
              <Play className="h-4 w-4" /> Play All
            </Button>
            <Button
              variant="outline"
              disabled={tracks.length === 0}
              onClick={() =>
                playQueue([...tracks].sort(() => Math.random() - 0.5), 0, `playlist-${playlist.slug}`)
              }
            >
              <Shuffle className="h-4 w-4" /> Shuffle
            </Button>
            <Button
              variant="subtle"
              size="icon"
              aria-label="Share playlist"
              onClick={async () => {
                await navigator.clipboard.writeText(window.location.href).catch(() => {});
                notify({ title: "Playlist link copied", type: "success" });
              }}
            >
              <Share2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {tracks.length > 0 ? (
        <div className="space-y-3 border-t border-[var(--border-subtle)] pt-8">
          {tracks.map((t) => (
            <TrackCard key={t.id} track={t} queue={tracks} view="list" />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<ListMusic className="h-6 w-6" />}
          title="Empty Playlist"
          description="No published tracks have been sequenced in this playlist yet."
        />
      )}
    </div>
  );
}
