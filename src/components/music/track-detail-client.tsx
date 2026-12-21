"use client";

import React from "react";
import Link from "next/link";
import {
  Disc3,
  ExternalLink,
  Heart,
  ListPlus,
  Pause,
  Play,
  Share2,
} from "lucide-react";
import { usePlayer } from "@/components/audio/player-context";
import { InteractiveWaveform } from "@/components/audio/waveform";
import { AudioVisualizer } from "@/components/audio/visualizer-canvas";
import { TrackCard } from "@/components/music/track-card";
import { useToast } from "@/components/ui/toast";
import { Badge, Button } from "@/components/ui/primitives";
import { cn, formatDuration, formatReleaseDate } from "@/lib/utils";
import type { PlayableTrack, Track } from "@/types/database";

export function TrackDetailClient({
  track,
  playable,
  relatedTracks,
  collaborators,
}: {
  track: Track;
  playable: PlayableTrack | null;
  relatedTracks: PlayableTrack[];
  collaborators: Array<{ id: string; role: string; credit_note: string | null; name: string }>;
}) {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    playTrack,
    seek,
    addToQueue,
    toggleFavourite,
    favouriteTrackIds,
  } = usePlayer();
  const { notify } = useToast();

  const isCurrent = playable ? currentTrack?.id === playable.id : false;
  const isThisPlaying = isCurrent && isPlaying;
  const isFav = favouriteTrackIds.has(track.id);

  const handleShare = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      notify({ title: "Track link copied", description: url, type: "success" });
    } catch {
      notify({ title: "Track URL", description: url, type: "info" });
    }
  };

  const extLinks = Object.entries(track.external_links || {}).filter(([, v]) => Boolean(v));

  return (
    <div className="space-y-16">
      <section className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-5">
          <div className="aspect-square w-full overflow-hidden rounded-3xl border border-[var(--border-gold)] bg-[var(--bg-elevated)] shadow-2xl">
            {track.artwork_url || track.album?.cover_image_url ? (
              <img
                src={track.artwork_url || track.album?.cover_image_url || ""}
                alt={`${track.title} artwork`}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-[#141414]">
                <Disc3 className="h-20 w-20 text-[#D4AF37]/40" />
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            {track.primary_genre && <Badge variant="gold">{track.primary_genre}</Badge>}
            {track.mood && <Badge>{track.mood}</Badge>}
            {track.album && (
              <Link href={`/releases/${track.album.slug}`}>
                <Badge>From: {track.album.title}</Badge>
              </Link>
            )}
          </div>

          <div>
            <h1 className="font-serif-editorial text-4xl font-medium leading-tight sm:text-5xl">
              {track.title}
            </h1>
            <p className="mt-2 text-sm uppercase tracking-[0.18em] text-[var(--accent-gold)]">
              {track.artist_name}
              {track.featured_artists.length > 0
                ? ` feat. ${track.featured_artists.join(", ")}`
                : ""}
            </p>
          </div>

          {/* Interactive Waveform & Primary Play Controls */}
          <div className="editorial-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                {playable && (
                  <Button
                    variant="gold"
                    size="lg"
                    onClick={() => playTrack(playable, [playable, ...relatedTracks], "track-page")}
                  >
                    {isThisPlaying ? (
                      <>
                        <Pause className="h-4 w-4" /> Pause
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4" /> Play Track
                      </>
                    )}
                  </Button>
                )}
                {playable && (
                  <Button
                    variant="outline"
                    size="md"
                    onClick={() => addToQueue(playable)}
                  >
                    <ListPlus className="h-4 w-4" /> Add to Queue
                  </Button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="subtle"
                  size="icon"
                  aria-label={isFav ? "Remove favourite" : "Favourite track"}
                  onClick={() => toggleFavourite(track.id)}
                >
                  <Heart className={cn("h-4 w-4", isFav && "fill-[#D4AF37] text-[#D4AF37]")} />
                </Button>
                <Button
                  variant="subtle"
                  size="icon"
                  aria-label="Share track"
                  onClick={handleShare}
                >
                  <Share2 className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <InteractiveWaveform
              peaks={playable?.waveformPeaks}
              duration={isCurrent && duration > 0 ? duration : track.duration_seconds}
              currentTime={isCurrent ? currentTime : 0}
              isActive={isCurrent}
              height={72}
              onSeek={(sec) => {
                if (isCurrent) seek(sec);
                else if (playable) playTrack(playable, [playable, ...relatedTracks], "track-page");
              }}
            />

            <div className="flex items-center justify-between font-mono text-xs text-[var(--text-muted)]">
              <span>{formatDuration(isCurrent ? currentTime : 0)}</span>
              <span>{formatDuration(track.duration_seconds)}</span>
            </div>
          </div>

          {isCurrent && <AudioVisualizer height={160} />}

          {track.description && (
            <div className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent-gold)]">
                Liner Notes
              </h2>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)] whitespace-pre-line">
                {track.description}
              </p>
            </div>
          )}

          {/* Specs & Credits Grid */}
          <div className="grid grid-cols-2 gap-4 border-y border-[var(--border-subtle)] py-5 sm:grid-cols-4 text-xs">
            <div>
              <p className="uppercase tracking-[0.14em] text-[var(--text-muted)]">Release Date</p>
              <p className="mt-1 font-medium text-[var(--text-primary)]">
                {formatReleaseDate(track.release_date)}
              </p>
            </div>
            <div>
              <p className="uppercase tracking-[0.14em] text-[var(--text-muted)]">Tempo / Key</p>
              <p className="mt-1 font-medium text-[var(--text-primary)]">
                {track.bpm ? `${track.bpm} BPM` : "—"} {track.musical_key ? `· ${track.musical_key}` : ""}
              </p>
            </div>
            <div>
              <p className="uppercase tracking-[0.14em] text-[var(--text-muted)]">Producer</p>
              <p className="mt-1 font-medium text-[var(--text-primary)]">
                {track.producer || "musicbyfelix"}
              </p>
            </div>
            <div>
              <p className="uppercase tracking-[0.14em] text-[var(--text-muted)]">ISRC</p>
              <p className="mt-1 font-mono text-[var(--text-primary)]">{track.isrc || "—"}</p>
            </div>
          </div>

          {/* Full Production Credits & Collaborators */}
          <div className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent-gold)]">
              Production Credits
            </h2>
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
              {track.composer && (
                <div className="border border-[var(--border-subtle)] p-3">
                  <dt className="text-[var(--text-muted)] uppercase tracking-[0.12em]">Composer</dt>
                  <dd className="mt-1 text-[var(--text-primary)] font-medium">{track.composer}</dd>
                </div>
              )}
              {track.mixing_engineer && (
                <div className="border border-[var(--border-subtle)] p-3">
                  <dt className="text-[var(--text-muted)] uppercase tracking-[0.12em]">Mixing Engineer</dt>
                  <dd className="mt-1 text-[var(--text-primary)] font-medium">{track.mixing_engineer}</dd>
                </div>
              )}
              {track.mastering_engineer && (
                <div className="border border-[var(--border-subtle)] p-3">
                  <dt className="text-[var(--text-muted)] uppercase tracking-[0.12em]">Mastering Engineer</dt>
                  <dd className="mt-1 text-[var(--text-primary)] font-medium">{track.mastering_engineer}</dd>
                </div>
              )}
              {collaborators.map((c) => (
                <div key={c.id} className="border border-[var(--border-subtle)] p-3">
                  <dt className="text-[var(--text-muted)] uppercase tracking-[0.12em]">{c.role}</dt>
                  <dd className="mt-1 text-[var(--text-primary)] font-medium">
                    {c.name} {c.credit_note ? `(${c.credit_note})` : ""}
                  </dd>
                </div>
              ))}
            </dl>
            {track.copyright_info && (
              <p className="text-xs text-[var(--text-muted)]">{track.copyright_info}</p>
            )}
          </div>

          {extLinks.length > 0 && (
            <div className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent-gold)]">
                External Platforms
              </h2>
              <div className="flex flex-wrap gap-2">
                {extLinks.map(([platform, url]) => (
                  <a
                    key={platform}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 border border-[var(--border-subtle)] px-3.5 py-2 text-xs uppercase tracking-[0.12em] hover:border-[#D4AF37] hover:text-[var(--accent-gold)]"
                  >
                    {platform}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {relatedTracks.length > 0 && (
        <section className="space-y-6 border-t border-[var(--border-subtle)] pt-12">
          <h2 className="font-serif-editorial text-3xl font-medium">Related Tracks</h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {relatedTracks.map((rt) => (
              <TrackCard key={rt.id} track={rt} queue={relatedTracks} sourceContext="related" />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
