"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Download,
  Heart,
  History,
  ListMusic,
  LogOut,
  Play,
  Plus,
  Settings,
  Trash2,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useTheme } from "@/components/providers/theme-provider";
import { usePlayer } from "@/components/audio/player-context";
import { useToast } from "@/components/ui/toast";
import { Badge, Button, EmptyState, Input, Label } from "@/components/ui/primitives";
import { formatDuration } from "@/lib/utils";
import type { PlayableTrack, Track } from "@/types/database";

interface ListenerPlaylistRow {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  is_public: boolean;
  playlist_tracks: Array<{
    id: string;
    position: number;
    track_id: string;
    track: Track | null;
  }>;
}

export function ListenerDashboard({
  userEmail,
  initialDisplayName,
  availableTracks,
}: {
  userEmail: string;
  initialDisplayName: string;
  availableTracks: PlayableTrack[];
}) {
  const router = useRouter();
  const { notify } = useToast();
  const { theme, setTheme } = useTheme();
  const { playTrack, playQueue } = usePlayer();

  const [tab, setTab] = useState<"favourites" | "playlists" | "history" | "settings">("favourites");
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [favTracks, setFavTracks] = useState<PlayableTrack[]>([]);
  const [favAlbums, setFavAlbums] = useState<Array<{ id: string; slug: string; title: string; artist_name: string }>>([]);
  const [history, setHistory] = useState<Array<{ track: PlayableTrack; last_played_at: string; played_seconds: number }>>([]);
  const [playlists, setPlaylists] = useState<ListenerPlaylistRow[]>([]);
  const [newPlaylistTitle, setNewPlaylistTitle] = useState("");
  const [newPlaylistPublic, setNewPlaylistPublic] = useState(false);
  const [selectedAddTrack, setSelectedAddTrack] = useState<Record<string, string>>({});
  const [confirmDelete, setConfirmDelete] = useState("");

  const toPlayable = (t: Track | null | undefined): PlayableTrack | null => {
    if (!t) return null;
    const streaming = t.audio_assets?.find((a) => a.asset_kind === "streaming");
    if (!streaming) return null;
    return {
      id: t.id,
      slug: t.slug,
      title: t.title,
      artistName: t.artist_name,
      durationSeconds: Number(t.duration_seconds || streaming.duration_seconds || 0),
      artworkUrl: t.artwork_url,
      streamUrl: `/api/stream/${t.id}`,
      waveformPeaks: (streaming.waveform_peaks as number[] | null) || null,
    };
  };

  const loadData = useCallback(async () => {
    const [favRes, plRes] = await Promise.all([
      fetch("/api/listener/favourites"),
      fetch("/api/listener/playlists"),
    ]);

    if (favRes.ok) {
      const fData = await favRes.json();
      setFavTracks(
        ((fData.favouriteTracks || []) as Array<{ track: Track }>)
          .map((r) => toPlayable(r.track))
          .filter((t): t is PlayableTrack => Boolean(t))
      );
      setFavAlbums(
        ((fData.favouriteAlbums || []) as Array<{ album: { id: string; slug: string; title: string; artist_name: string } | null }>)
          .map((r) => r.album)
          .filter((a): a is NonNullable<typeof a> => Boolean(a))
      );
      setHistory(
        ((fData.recentlyPlayed || []) as Array<{ track: Track; last_played_at: string; played_seconds: number }>)
          .map((r) => {
            const p = toPlayable(r.track);
            return p ? { track: p, last_played_at: r.last_played_at, played_seconds: r.played_seconds } : null;
          })
          .filter((x): x is NonNullable<typeof x> => Boolean(x))
      );
    }

    if (plRes.ok) {
      const pData = await plRes.json();
      setPlaylists(pData.playlists || []);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(t);
  }, [loadData]);

  const handleCreatePlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlaylistTitle.trim()) return;
    const res = await fetch("/api/listener/playlists", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: newPlaylistTitle.trim(),
        is_public: newPlaylistPublic,
      }),
    });
    if (res.ok) {
      setNewPlaylistTitle("");
      notify({ title: "Playlist created", type: "success" });
      loadData();
    }
  };

  const handleReorderPlaylistTrack = async (
    playlist: ListenerPlaylistRow,
    fromIdx: number,
    toIdx: number
  ) => {
    const sorted = [...playlist.playlist_tracks].sort((a, b) => a.position - b.position);
    const [moved] = sorted.splice(fromIdx, 1);
    if (!moved) return;
    sorted.splice(toIdx, 0, moved);
    const orderedTrackIds = sorted.map((item) => item.track_id);

    await fetch(`/api/listener/playlists/${playlist.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedTrackIds }),
    });
    loadData();
  };

  const handleAddTrackToPlaylist = async (playlistId: string) => {
    const trackId = selectedAddTrack[playlistId];
    if (!trackId) return;
    await fetch(`/api/listener/playlists/${playlistId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ addTrackId: trackId }),
    });
    notify({ title: "Track added to playlist", type: "success" });
    loadData();
  };

  const handleExportPersonalData = async () => {
    const res = await fetch("/api/listener/account");
    if (!res.ok) return;
    const data = await res.json();
    const blob = new Blob([JSON.stringify(data.exportData, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "musicbyfelix-my-data.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteAccount = async () => {
    if (confirmDelete !== "DELETE") {
      notify({ title: 'Type "DELETE" to confirm account removal', type: "error" });
      return;
    }
    const res = await fetch("/api/listener/account", { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      notify({ title: "Could not delete account", description: data.error, type: "error" });
      return;
    }
    const supabase = createSupabaseBrowserClient();
    await supabase?.auth.signOut();
    router.push("/");
    router.refresh();
  };

  const handleSignOut = async () => {
    const supabase = createSupabaseBrowserClient();
    await supabase?.auth.signOut();
    router.push("/");
    router.refresh();
  };

  return (
    <div className="space-y-8">
      {/* Header & Sign Out */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent-gold)]">
            Listener Sanctuary
          </p>
          <h1 className="mt-1 font-serif-editorial text-4xl font-medium">
            Welcome, {displayName || userEmail}
          </h1>
          <p className="text-xs text-[var(--text-muted)]">{userEmail}</p>
        </div>

        <Button variant="outline" onClick={handleSignOut}>
          <LogOut className="h-4 w-4" /> Sign Out
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-4">
        {[
          { id: "favourites", label: "Favourites", icon: Heart },
          { id: "playlists", label: "Personal Playlists", icon: ListMusic },
          { id: "history", label: "Listening History", icon: History },
          { id: "settings", label: "Account & Privacy", icon: Settings },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`inline-flex items-center gap-2 border px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] ${
                tab === item.id
                  ? "border-[#D4AF37] bg-[#D4AF37]/15 text-[var(--accent-gold)]"
                  : "border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {item.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {tab === "favourites" && (
        <div className="space-y-8">
          <div className="space-y-3">
            <h2 className="font-serif-editorial text-2xl font-medium">Favourite Tracks</h2>
            {favTracks.length > 0 ? (
              <div className="space-y-2">
                {favTracks.map((t) => (
                  <div key={t.id} className="editorial-card flex items-center justify-between px-4 py-3">
                    <div>
                      <p className="text-sm font-medium">{t.title}</p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {t.artistName} · {formatDuration(t.durationSeconds)}
                      </p>
                    </div>
                    <Button variant="gold" size="sm" onClick={() => playTrack(t, favTracks)}>
                      <Play className="h-3.5 w-3.5" /> Play
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={<Heart className="h-5 w-5" />}
                title="No Favourite Tracks Yet"
                description="Tap the heart icon on any track across the catalogue to build your personal favourites."
              />
            )}
          </div>

          {favAlbums.length > 0 && (
            <div className="space-y-3">
              <h2 className="font-serif-editorial text-2xl font-medium">Favourite Albums</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {favAlbums.map((a) => (
                  <Link key={a.id} href={`/releases/${a.slug}`} className="editorial-card p-4">
                    <p className="font-serif-editorial text-xl">{a.title}</p>
                    <p className="text-xs text-[var(--text-muted)]">{a.artist_name}</p>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === "playlists" && (
        <div className="space-y-8">
          <form onSubmit={handleCreatePlaylist} className="editorial-card p-5 flex flex-wrap items-end gap-4">
            <div className="flex-1 min-w-[220px]">
              <Label htmlFor="pl-title">New Personal Playlist</Label>
              <Input
                id="pl-title"
                value={newPlaylistTitle}
                onChange={(e) => setNewPlaylistTitle(e.target.value)}
                placeholder="Late Night Study Mix..."
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] h-10">
              <input
                type="checkbox"
                checked={newPlaylistPublic}
                onChange={(e) => setNewPlaylistPublic(e.target.checked)}
                className="accent-[#D4AF37]"
              />
              Make Public (Private by default)
            </label>
            <Button type="submit" variant="gold">
              <Plus className="h-4 w-4" /> Create Playlist
            </Button>
          </form>

          {playlists.length > 0 ? (
            <div className="space-y-6">
              {playlists.map((pl) => {
                const sortedTracks = [...(pl.playlist_tracks || [])].sort(
                  (a, b) => a.position - b.position
                );
                const playableList = sortedTracks
                  .map((item) => toPlayable(item.track))
                  .filter((t): t is PlayableTrack => Boolean(t));

                return (
                  <div key={pl.id} className="editorial-card p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-serif-editorial text-2xl font-medium">{pl.title}</h3>
                          <Badge variant={pl.is_public ? "gold" : "default"}>
                            {pl.is_public ? "Public" : "Private"}
                          </Badge>
                        </div>
                        <p className="text-xs text-[var(--text-muted)]">
                          {sortedTracks.length} track(s)
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {playableList.length > 0 && (
                          <Button
                            variant="gold"
                            size="sm"
                            onClick={() => playQueue(playableList, 0, `playlist-${pl.slug}`)}
                          >
                            <Play className="h-3.5 w-3.5" /> Play All
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={async () => {
                            await fetch(`/api/listener/playlists/${pl.id}`, {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ is_public: !pl.is_public }),
                            });
                            loadData();
                          }}
                        >
                          Switch to {pl.is_public ? "Private" : "Public"}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={async () => {
                            await fetch(`/api/listener/playlists/${pl.id}`, { method: "DELETE" });
                            loadData();
                          }}
                        >
                          <Trash2 className="h-4 w-4 text-red-400" />
                        </Button>
                      </div>
                    </div>

                    {/* Add track selector */}
                    {availableTracks.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        <select
                          value={selectedAddTrack[pl.id] || ""}
                          onChange={(e) =>
                            setSelectedAddTrack((prev) => ({ ...prev, [pl.id]: e.target.value }))
                          }
                          aria-label={`Add track to ${pl.title}`}
                          className="h-9 flex-1 border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs"
                        >
                          <option value="">Select published track to add...</option>
                          {availableTracks.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.title} — {t.artistName}
                            </option>
                          ))}
                        </select>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleAddTrackToPlaylist(pl.id)}
                        >
                          Add Track
                        </Button>
                      </div>
                    )}

                    {/* Track list with drag/reorder controls */}
                    <ul className="space-y-2">
                      {sortedTracks.map((item, idx) => (
                        <li
                          key={item.id}
                          draggable
                          onDragStart={(e) => e.dataTransfer.setData("text/plain", String(idx))}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={(e) => {
                            e.preventDefault();
                            const from = Number(e.dataTransfer.getData("text/plain"));
                            if (Number.isInteger(from) && from !== idx) {
                              handleReorderPlaylistTrack(pl, from, idx);
                            }
                          }}
                          className="flex items-center justify-between gap-2 border border-[var(--border-subtle)] px-3 py-2 text-xs cursor-move"
                        >
                          <span>
                            {idx + 1}. {item.track?.title || "Track"}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleReorderPlaylistTrack(pl, idx, idx - 1)}
                              aria-label="Move track up"
                              className="p-1 disabled:opacity-30"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === sortedTracks.length - 1}
                              onClick={() => handleReorderPlaylistTrack(pl, idx, idx + 1)}
                              aria-label="Move track down"
                              className="p-1 disabled:opacity-30"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await fetch(`/api/listener/playlists/${pl.id}`, {
                                  method: "PATCH",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ removeTrackId: item.track_id }),
                                });
                                loadData();
                              }}
                              aria-label="Remove track from playlist"
                              className="p-1 text-red-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={<ListMusic className="h-5 w-5" />}
              title="No Personal Playlists"
              description="Create private or shareable playlists above to organize your favourite productions."
            />
          )}
        </div>
      )}

      {tab === "history" && (
        <div className="space-y-4">
          <h2 className="font-serif-editorial text-2xl font-medium">Recently Played</h2>
          {history.length > 0 ? (
            <div className="space-y-2">
              {history.map((h) => (
                <div
                  key={h.track.id}
                  className="editorial-card flex items-center justify-between px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-medium">{h.track.title}</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      Listened {formatDuration(h.played_seconds)} · Last played{" "}
                      {new Date(h.last_played_at).toLocaleDateString()}
                    </p>
                  </div>
                  <Button variant="gold" size="sm" onClick={() => playTrack(h.track)}>
                    <Play className="h-3.5 w-3.5" /> Resume
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<History className="h-5 w-5" />}
              title="No Listening History Yet"
              description="Tracks you stream while signed in will appear here with resume support."
            />
          )}
        </div>
      )}

      {tab === "settings" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="editorial-card p-6 space-y-4">
            <h2 className="font-serif-editorial text-2xl font-medium">Profile & Preferences</h2>
            <div>
              <Label htmlFor="acct-display">Display Name</Label>
              <Input
                id="acct-display"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>
            <div>
              <Label>Theme Preference</Label>
              <div className="flex gap-2">
                <Button
                  variant={theme === "dark" ? "gold" : "outline"}
                  size="sm"
                  onClick={() => setTheme("dark")}
                >
                  Obsidian Dark
                </Button>
                <Button
                  variant={theme === "light" ? "gold" : "outline"}
                  size="sm"
                  onClick={() => setTheme("light")}
                >
                  Ivory Light
                </Button>
              </div>
            </div>
            <Button
              variant="gold"
              onClick={async () => {
                const res = await fetch("/api/listener/account", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ display_name: displayName }),
                });
                if (res.ok) notify({ title: "Profile updated", type: "success" });
              }}
            >
              Save Profile Settings
            </Button>
          </div>

          <div className="editorial-card p-6 space-y-5">
            <h2 className="font-serif-editorial text-2xl font-medium">Personal Data & Deletion</h2>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              Download a full copy of your profile, favourites, playlists, and listening history, or permanently delete your listener account.
            </p>
            <Button variant="outline" onClick={handleExportPersonalData}>
              <Download className="h-4 w-4" /> Export My Data (JSON)
            </Button>

            <div className="border-t border-[var(--border-subtle)] pt-4 space-y-3">
              <Label htmlFor="confirm-del">Type DELETE to permanently remove account</Label>
              <Input
                id="confirm-del"
                value={confirmDelete}
                onChange={(e) => setConfirmDelete(e.target.value)}
                placeholder="DELETE"
              />
              <Button variant="danger" onClick={handleDeleteAccount}>
                <Trash2 className="h-4 w-4" /> Permanently Delete Account
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
