"use client";

import React, { useMemo, useState } from "react";
import { Disc3, LayoutGrid, List, Play, Search, TrendingUp, Sparkles } from "lucide-react";
import type { PlayableTrack } from "@/types/database";
import { TrackCard } from "@/components/music/track-card";
import { usePlayer } from "@/components/audio/player-context";
import { Button, EmptyState, Input } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export function CatalogueClient({
  tracks,
  trendingTracks,
  featuredTracks,
}: {
  tracks: PlayableTrack[];
  trendingTracks: PlayableTrack[];
  featuredTracks: PlayableTrack[];
}) {
  const { playQueue } = usePlayer();

  const [search, setSearch] = useState("");
  const [genre, setGenre] = useState("all");
  const [mood, setMood] = useState("all");
  const [year, setYear] = useState("all");
  const [sort, setSort] = useState<"newest" | "oldest" | "title" | "popular">("newest");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const genres = useMemo(
    () =>
      Array.from(
        new Set(tracks.map((t) => t.primaryGenre).filter((g): g is string => Boolean(g)))
      ).sort(),
    [tracks]
  );

  const moods = useMemo(
    () =>
      Array.from(
        new Set(tracks.map((t) => t.mood).filter((m): m is string => Boolean(m)))
      ).sort(),
    [tracks]
  );

  const years = useMemo(
    () =>
      Array.from(
        new Set(
          tracks
            .map((t) => (t.releaseDate ? t.releaseDate.slice(0, 4) : null))
            .filter((y): y is string => Boolean(y))
        )
      ).sort((a, b) => b.localeCompare(a)),
    [tracks]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = tracks.filter((t) => {
      if (genre !== "all" && t.primaryGenre !== genre) return false;
      if (mood !== "all" && t.mood !== mood) return false;
      if (year !== "all" && !t.releaseDate?.startsWith(year)) return false;
      if (q) {
        const hay = `${t.title} ${t.artistName} ${t.primaryGenre || ""} ${t.mood || ""} ${t.albumTitle || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sort === "title") {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sort === "oldest") {
      sorted.sort((a, b) => (a.releaseDate || "").localeCompare(b.releaseDate || ""));
    } else if (sort === "newest") {
      sorted.sort((a, b) => (b.releaseDate || "").localeCompare(a.releaseDate || ""));
    }
    return sorted;
  }, [genre, mood, search, sort, tracks, year]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-12">
      {/* Featured & Trending highlights */}
      {(featuredTracks.length > 0 || trendingTracks.length > 0) && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {featuredTracks.length > 0 && (
            <div className="editorial-card p-5">
              <div className="mb-3 flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent-gold)]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Featured Selection
                </span>
                <button
                  type="button"
                  onClick={() => playQueue(featuredTracks, 0, "catalogue-featured")}
                  className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[var(--text-secondary)] hover:text-[var(--accent-gold)]"
                >
                  <Play className="h-3 w-3" /> Play All
                </button>
              </div>
              <div className="space-y-2">
                {featuredTracks.slice(0, 3).map((t) => (
                  <TrackCard key={t.id} track={t} queue={featuredTracks} view="list" />
                ))}
              </div>
            </div>
          )}

          {trendingTracks.length > 0 && (
            <div className="editorial-card p-5">
              <div className="mb-3 flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent-gold)]">
                  <TrendingUp className="h-3.5 w-3.5" />
                  Trending on musicbyfelix
                </span>
                <button
                  type="button"
                  onClick={() => playQueue(trendingTracks, 0, "catalogue-trending")}
                  className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[var(--text-secondary)] hover:text-[var(--accent-gold)]"
                >
                  <Play className="h-3 w-3" /> Play All
                </button>
              </div>
              <div className="space-y-2">
                {trendingTracks.slice(0, 3).map((t) => (
                  <TrackCard key={t.id} track={t} queue={trendingTracks} view="list" />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Search, Filters & View Switcher */}
      <div className="editorial-card p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[var(--text-muted)]" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search track title, artist, album, or genre..."
              aria-label="Search music catalogue"
              className="pl-10"
            />
          </div>

          <select
            value={genre}
            onChange={(e) => {
              setGenre(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by genre"
            className="md:col-span-2 h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs text-[var(--text-primary)]"
          >
            <option value="all">All Genres</option>
            {genres.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <select
            value={mood}
            onChange={(e) => {
              setMood(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by mood"
            className="md:col-span-2 h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs text-[var(--text-primary)]"
          >
            <option value="all">All Moods</option>
            {moods.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <select
            value={year}
            onChange={(e) => {
              setYear(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by release year"
            className="md:col-span-1 h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 text-xs text-[var(--text-primary)]"
          >
            <option value="all">Year</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as typeof sort)}
            aria-label="Sort tracks"
            className="md:col-span-2 h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs text-[var(--text-primary)]"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="title">Title (A–Z)</option>
            <option value="popular">Popularity</option>
          </select>
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
          <p className="text-xs text-[var(--text-muted)]">
            Showing <span className="text-[var(--text-primary)] font-medium">{filtered.length}</span>{" "}
            published track{filtered.length === 1 ? "" : "s"}
          </p>
          <div className="flex items-center gap-2">
            {filtered.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => playQueue(filtered, 0, "catalogue-filtered")}
              >
                <Play className="h-3.5 w-3.5" /> Play Filtered
              </Button>
            )}
            <div className="flex rounded-full border border-[var(--border-subtle)] p-0.5">
              <button
                type="button"
                onClick={() => setView("grid")}
                aria-label="Grid view"
                className={cn(
                  "rounded-full p-2",
                  view === "grid"
                    ? "bg-[#D4AF37]/15 text-[var(--accent-gold)]"
                    : "text-[var(--text-muted)]"
                )}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setView("list")}
                aria-label="List view"
                className={cn(
                  "rounded-full p-2",
                  view === "list"
                    ? "bg-[#D4AF37]/15 text-[var(--accent-gold)]"
                    : "text-[var(--text-muted)]"
                )}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Results */}
      {paged.length > 0 ? (
        <>
          <div
            className={cn(
              view === "grid"
                ? "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4"
                : "space-y-3"
            )}
          >
            {paged.map((t) => (
              <TrackCard
                key={t.id}
                track={t}
                queue={filtered}
                view={view}
                sourceContext="catalogue"
              />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <span className="text-xs text-[var(--text-muted)]">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </>
      ) : (
        <EmptyState
          icon={<Disc3 className="h-6 w-6" />}
          title={tracks.length === 0 ? "Catalogue Coming Soon" : "No Matching Tracks"}
          description={
            tracks.length === 0
              ? "Published tracks will appear here as soon as they are uploaded and released from the Studio Admin Dashboard."
              : "Try clearing one of your active genre, mood, or search filters."
          }
          action={
            tracks.length > 0 ? (
              <Button
                variant="outline"
                onClick={() => {
                  setSearch("");
                  setGenre("all");
                  setMood("all");
                  setYear("all");
                }}
              >
                Reset Filters
              </Button>
            ) : undefined
          }
        />
      )}
    </div>
  );
}
