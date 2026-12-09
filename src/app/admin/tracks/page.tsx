"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Copy,
  Edit3,
  Image as ImageIcon,
  Play,
  Plus,
  Terminal,
  Trash2,
  Upload,
  Wand2,
} from "lucide-react";
import { UploadManager } from "@/components/admin/upload-manager";
import { extractBrowserAudioMetadata, uploadFileDirect } from "@/lib/upload-client";
import { usePlayer } from "@/components/audio/player-context";
import { useToast } from "@/components/ui/toast";
import { Badge, Button, Input, Label, Textarea } from "@/components/ui/primitives";
import { formatDuration, slugify } from "@/lib/utils";
import type { Album, Track } from "@/types/database";

export default function AdminTracksPage() {
  const { notify } = useToast();
  const { playTrack } = usePlayer();

  const [tracks, setTracks] = useState<Track[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<Partial<Track> | null>(null);
  const [replacingAudioTrackId, setReplacingAudioTrackId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    const params = new URLSearchParams();
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (search.trim()) params.set("search", search.trim());
    const [tRes, aRes] = await Promise.all([
      fetch(`/api/admin/tracks?${params.toString()}`),
      fetch("/api/admin/albums"),
    ]);
    if (tRes.ok) {
      const td = await tRes.json();
      setTracks(td.tracks || []);
    }
    if (aRes.ok) {
      const ad = await aRes.json();
      setAlbums(ad.albums || []);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadAll();
    }, 0);
    return () => clearTimeout(t);
  }, [loadAll]);

  const handleBulkAction = async (action: "publish" | "unpublish" | "archive") => {
    if (selectedIds.size === 0) return;
    const res = await fetch("/api/admin/tracks/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trackIds: Array.from(selectedIds), action }),
    });
    const data = await res.json();
    if (res.ok) {
      notify({
        title: `Bulk ${action} complete`,
        description: data.reason || `Updated ${data.updatedCount} track(s).`,
        type: data.skippedCount > 0 ? "info" : "success",
      });
      setSelectedIds(new Set());
      loadAll();
    }
  };

  const handleSaveTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const isNew = !editing.id;
    const endpoint = isNew ? "/api/admin/tracks" : `/api/admin/tracks/${editing.id}`;
    const method = isNew ? "POST" : "PATCH";

    const payload = {
      title: editing.title || "Untitled Track",
      slug: editing.slug || slugify(editing.title || "untitled"),
      artist_name: editing.artist_name || "musicbyfelix",
      featured_artists: editing.featured_artists || [],
      composer: editing.composer || null,
      producer: editing.producer || "musicbyfelix",
      mixing_engineer: editing.mixing_engineer || null,
      mastering_engineer: editing.mastering_engineer || null,
      primary_genre: editing.primary_genre || null,
      subgenre: editing.subgenre || null,
      mood: editing.mood || null,
      bpm: editing.bpm ? Number(editing.bpm) : null,
      musical_key: editing.musical_key || null,
      release_date: editing.release_date || null,
      description: editing.description || null,
      copyright_info: editing.copyright_info || null,
      isrc: editing.isrc || null,
      album_id: editing.album_id || null,
      track_order: Number(editing.track_order || 1),
      artwork_url: editing.artwork_url || null,
      is_featured: Boolean(editing.is_featured),
      visibility: editing.visibility || "public",
      status: editing.status || "draft",
    };

    const res = await fetch(endpoint, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      notify({ title: "Save failed", description: data.error, type: "error" });
      return;
    }

    notify({ title: isNew ? "Track created" : "Track updated", type: "success" });
    setEditing(null);
    loadAll();
  };

  const handleArtworkUpload = async (trackId: string, file: File) => {
    try {
      const controller = new AbortController();
      const res = await uploadFileDirect({
        file,
        prefixCategory: "artwork",
        trackId,
        signal: controller.signal,
        onProgress: () => {},
      });
      await fetch(`/api/admin/tracks/${trackId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          artwork_url: res.publicUrl,
          artwork_storage_object_id: res.storageObjectId,
        }),
      });
      notify({ title: "Track artwork updated", type: "success" });
      loadAll();
    } catch (err) {
      notify({
        title: "Artwork upload failed",
        description: err instanceof Error ? err.message : "Error",
        type: "error",
      });
    }
  };

  const handleBrowserQuickPrepare = async (track: Track) => {
    // Convenience for small MP3/M4A/AAC tracks already uploaded as 'original'
    const streamingAsset = track.audio_assets?.find((a) => a.asset_kind === "streaming");
    const origAsset = track.audio_assets?.find((a) => a.asset_kind === "original");
    if (!streamingAsset && !origAsset) {
      notify({ title: "Upload audio first", type: "error" });
      return;
    }

    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".mp3,.m4a,.aac,audio/*";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      const meta = await extractBrowserAudioMetadata(file);
      const res = await fetch(`/api/admin/tracks/${track.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "register_streaming_from_asset",
          waveformPeaks: meta.waveformPeaks || [],
          durationSeconds: meta.durationSeconds || track.duration_seconds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify({ title: "FFmpeg Required", description: data.error, type: "error" });
      } else {
        notify({ title: "Track marked Ready for Publishing", type: "success" });
        loadAll();
      }
    };
    input.click();
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent-gold)]">
            Audio Engineering & Catalogue
          </p>
          <h1 className="mt-1 font-serif-editorial text-3xl font-medium sm:text-4xl">
            Tracks & Direct Upload
          </h1>
        </div>
        <Button
          variant="gold"
          onClick={() =>
            setEditing({
              title: "",
              slug: "",
              artist_name: "musicbyfelix",
              producer: "musicbyfelix",
              visibility: "public",
              status: "draft",
              track_order: 1,
            })
          }
        >
          <Plus className="h-4 w-4" /> New Track Entry
        </Button>
      </div>

      {/* Multi-file direct-to-storage uploader */}
      <UploadManager onUploaded={() => loadAll()} />

      {/* Local FFmpeg Processing CLI Banner */}
      <div className="editorial-card border-[#D4AF37]/30 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-start gap-3">
          <Terminal className="h-4 w-4 text-[#D4AF37] shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-[var(--text-primary)]">
              Studio FFmpeg Processing Utility (WAV / FLAC / AIFF → 320 kbps Streaming + Waveform Peaks)
            </p>
            <p className="mt-0.5 text-[var(--text-secondary)]">
              Process pending studio masters cleanly without serverless timeout limits:{" "}
              <code className="bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[#D4AF37]">
                npm run process-audio -- --pending
              </code>
            </p>
          </div>
        </div>
      </div>

      {/* Replace Audio Drawer */}
      {replacingAudioTrackId && (
        <div className="editorial-card border-[#D4AF37] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D4AF37]">
              Replace Audio Asset for Track
            </h3>
            <Button variant="ghost" size="sm" onClick={() => setReplacingAudioTrackId(null)}>
              Close
            </Button>
          </div>
          <UploadManager
            targetTrackId={replacingAudioTrackId}
            autoCreateTracks={false}
            onUploaded={() => {
              setReplacingAudioTrackId(null);
              loadAll();
            }}
          />
        </div>
      )}

      {/* Metadata Editor Modal/Panel */}
      {editing && (
        <form onSubmit={handleSaveTrack} className="editorial-card border-[#D4AF37] p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <h2 className="font-serif-editorial text-2xl font-medium">
              {editing.id ? `Edit: ${editing.title}` : "Create Track Metadata"}
            </h2>
            <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(null)}>
              Cancel
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <Label>Track Title *</Label>
              <Input
                required
                value={editing.title || ""}
                onChange={(e) =>
                  setEditing((prev) => ({
                    ...prev,
                    title: e.target.value,
                    slug: prev?.id ? prev.slug : slugify(e.target.value),
                  }))
                }
              />
            </div>
            <div>
              <Label>URL Slug *</Label>
              <Input
                required
                value={editing.slug || ""}
                onChange={(e) => setEditing((p) => ({ ...p, slug: slugify(e.target.value) }))}
              />
            </div>
            <div>
              <Label>Artist Name</Label>
              <Input
                value={editing.artist_name || "musicbyfelix"}
                onChange={(e) => setEditing((p) => ({ ...p, artist_name: e.target.value }))}
              />
            </div>
            <div>
              <Label>Primary Genre</Label>
              <Input
                value={editing.primary_genre || ""}
                onChange={(e) => setEditing((p) => ({ ...p, primary_genre: e.target.value }))}
                placeholder="Cinematic Electronic"
              />
            </div>
            <div>
              <Label>Subgenre</Label>
              <Input
                value={editing.subgenre || ""}
                onChange={(e) => setEditing((p) => ({ ...p, subgenre: e.target.value }))}
              />
            </div>
            <div>
              <Label>Mood</Label>
              <Input
                value={editing.mood || ""}
                onChange={(e) => setEditing((p) => ({ ...p, mood: e.target.value }))}
                placeholder="Nocturnal, Introspective"
              />
            </div>
            <div>
              <Label>BPM</Label>
              <Input
                type="number"
                value={editing.bpm ?? ""}
                onChange={(e) =>
                  setEditing((p) => ({ ...p, bpm: e.target.value ? Number(e.target.value) : null }))
                }
              />
            </div>
            <div>
              <Label>Musical Key</Label>
              <Input
                value={editing.musical_key || ""}
                onChange={(e) => setEditing((p) => ({ ...p, musical_key: e.target.value }))}
                placeholder="F# Minor"
              />
            </div>
            <div>
              <Label>Release Date</Label>
              <Input
                type="date"
                value={editing.release_date || ""}
                onChange={(e) => setEditing((p) => ({ ...p, release_date: e.target.value }))}
              />
            </div>
            <div>
              <Label>Composer</Label>
              <Input
                value={editing.composer || ""}
                onChange={(e) => setEditing((p) => ({ ...p, composer: e.target.value }))}
              />
            </div>
            <div>
              <Label>Producer</Label>
              <Input
                value={editing.producer || ""}
                onChange={(e) => setEditing((p) => ({ ...p, producer: e.target.value }))}
              />
            </div>
            <div>
              <Label>Mixing Engineer</Label>
              <Input
                value={editing.mixing_engineer || ""}
                onChange={(e) => setEditing((p) => ({ ...p, mixing_engineer: e.target.value }))}
              />
            </div>
            <div>
              <Label>Mastering Engineer</Label>
              <Input
                value={editing.mastering_engineer || ""}
                onChange={(e) => setEditing((p) => ({ ...p, mastering_engineer: e.target.value }))}
              />
            </div>
            <div>
              <Label>ISRC</Label>
              <Input
                value={editing.isrc || ""}
                onChange={(e) => setEditing((p) => ({ ...p, isrc: e.target.value }))}
              />
            </div>
            <div>
              <Label>Album Assignment</Label>
              <select
                value={editing.album_id || ""}
                onChange={(e) => setEditing((p) => ({ ...p, album_id: e.target.value || null }))}
                className="flex h-10 w-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
              >
                <option value="">Standalone Single</option>
                {albums.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label>Visibility</Label>
              <select
                value={editing.visibility || "public"}
                onChange={(e) =>
                  setEditing((p) => ({ ...p, visibility: e.target.value as Track["visibility"] }))
                }
                className="flex h-10 w-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
              >
                <option value="public">Public</option>
                <option value="unlisted">Unlisted (Share link only)</option>
                <option value="private">Private</option>
              </select>
            </div>
            <div>
              <Label>Status</Label>
              <select
                value={editing.status || "draft"}
                onChange={(e) =>
                  setEditing((p) => ({ ...p, status: e.target.value as Track["status"] }))
                }
                className="flex h-10 w-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
              >
                <option value="draft">Draft</option>
                <option value="processing">Processing</option>
                <option value="ready">Ready</option>
                <option value="published">Published (Requires streaming asset)</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <div className="flex items-center gap-2 pt-6">
              <input
                id="trk-featured"
                type="checkbox"
                checked={Boolean(editing.is_featured)}
                onChange={(e) => setEditing((p) => ({ ...p, is_featured: e.target.checked }))}
                className="accent-[#D4AF37]"
              />
              <label htmlFor="trk-featured" className="text-xs">
                Feature on Homepage
              </label>
            </div>
          </div>

          <div>
            <Label>Description / Liner Notes</Label>
            <Textarea
              value={editing.description || ""}
              onChange={(e) => setEditing((p) => ({ ...p, description: e.target.value }))}
            />
          </div>

          <div>
            <Label>Copyright Notice</Label>
            <Input
              value={editing.copyright_info || ""}
              onChange={(e) => setEditing((p) => ({ ...p, copyright_info: e.target.value }))}
              placeholder="℗ & © 2026 musicbyfelix"
            />
          </div>

          <Button type="submit" variant="gold">
            Save Track Metadata
          </Button>
        </form>
      )}

      {/* Search, Filter & Bulk Actions */}
      <div className="editorial-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter tracks..."
            className="w-56 h-9 text-xs"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs"
          >
            <option value="all">All Statuses</option>
            <option value="draft">Draft</option>
            <option value="processing">Processing</option>
            <option value="ready">Ready</option>
            <option value="published">Published</option>
            <option value="failed">Failed</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        {selectedIds.size > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[var(--accent-gold)]">
              {selectedIds.size} selected
            </span>
            <Button variant="gold" size="sm" onClick={() => handleBulkAction("publish")}>
              Bulk Publish
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleBulkAction("unpublish")}>
              Bulk Unpublish
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleBulkAction("archive")}>
              Bulk Archive
            </Button>
          </div>
        )}
      </div>

      {/* Tracks Table */}
      <div className="editorial-card overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--border-subtle)] text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
            <tr>
              <th className="p-3">
                <input
                  type="checkbox"
                  aria-label="Select all tracks"
                  checked={tracks.length > 0 && selectedIds.size === tracks.length}
                  onChange={(e) =>
                    setSelectedIds(
                      e.target.checked ? new Set(tracks.map((t) => t.id)) : new Set()
                    )
                  }
                />
              </th>
              <th className="p-3">Track</th>
              <th className="p-3">Assets</th>
              <th className="p-3">Status</th>
              <th className="p-3">Plays</th>
              <th className="p-3">Duration</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {tracks.map((track) => {
              const hasStreaming = Boolean(
                track.audio_assets?.some((a) => a.asset_kind === "streaming")
              );
              const hasOriginal = Boolean(
                track.audio_assets?.some((a) => a.asset_kind === "original")
              );

              return (
                <tr key={track.id} className="border-b border-[var(--border-subtle)]">
                  <td className="p-3">
                    <input
                      type="checkbox"
                      aria-label={`Select ${track.title}`}
                      checked={selectedIds.has(track.id)}
                      onChange={(e) => {
                        setSelectedIds((prev) => {
                          const next = new Set(prev);
                          if (e.target.checked) next.add(track.id);
                          else next.delete(track.id);
                          return next;
                        });
                      }}
                    />
                  </td>
                  <td className="p-3">
                    <p className="font-medium text-[var(--text-primary)]">{track.title}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {track.artist_name} · {track.primary_genre || "No genre"}
                    </p>
                  </td>
                  <td className="p-3 space-x-1">
                    <Badge variant={hasOriginal ? "gold" : "default"}>
                      {hasOriginal ? "Master" : "No Master"}
                    </Badge>
                    <Badge variant={hasStreaming ? "success" : "warning"}>
                      {hasStreaming ? "Stream Ready" : "Needs FFmpeg"}
                    </Badge>
                  </td>
                  <td className="p-3">
                    <Badge variant={track.status === "published" ? "gold" : "default"}>
                      {track.status}
                    </Badge>
                  </td>
                  <td className="p-3 font-mono">{track.play_count}</td>
                  <td className="p-3 font-mono">{formatDuration(track.duration_seconds)}</td>
                  <td className="p-3">
                    <div className="flex items-center justify-end gap-1.5">
                      {hasStreaming && (
                        <button
                          type="button"
                          title="Preview stream"
                          onClick={() =>
                            playTrack({
                              id: track.id,
                              slug: track.slug,
                              title: track.title,
                              artistName: track.artist_name,
                              durationSeconds: track.duration_seconds,
                              artworkUrl: track.artwork_url,
                              streamUrl: `/api/stream/${track.id}`,
                              waveformPeaks:
                                (track.audio_assets?.find((a) => a.asset_kind === "streaming")
                                  ?.waveform_peaks as number[] | null) || null,
                            })
                          }
                          className="p-1.5 text-[#D4AF37] hover:bg-[#D4AF37]/10"
                        >
                          <Play className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        title="Edit metadata"
                        onClick={() => setEditing(track)}
                        className="p-1.5 hover:text-[#D4AF37]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Replace audio"
                        onClick={() => setReplacingAudioTrackId(track.id)}
                        className="p-1.5 hover:text-[#D4AF37]"
                      >
                        <Upload className="h-3.5 w-3.5" />
                      </button>
                      <label title="Upload artwork" className="cursor-pointer p-1.5 hover:text-[#D4AF37]">
                        <ImageIcon className="h-3.5 w-3.5" />
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/avif"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleArtworkUpload(track.id, f);
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        title="Copy FFmpeg CLI command"
                        onClick={() => {
                          const cmd = `npm run process-audio -- --track-id ${track.id}`;
                          navigator.clipboard.writeText(cmd).catch(() => {});
                          notify({ title: "Copied FFmpeg command", description: cmd, type: "info" });
                        }}
                        className="p-1.5 hover:text-[#D4AF37]"
                      >
                        <Terminal className="h-3.5 w-3.5" />
                      </button>
                      {!hasStreaming && (
                        <button
                          type="button"
                          title="Quick browser waveform prepare (small MP3/M4A)"
                          onClick={() => handleBrowserQuickPrepare(track)}
                          className="p-1.5 hover:text-[#D4AF37]"
                        >
                          <Wand2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        title="Duplicate metadata"
                        onClick={async () => {
                          await fetch(`/api/admin/tracks/${track.id}`, {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ action: "duplicate" }),
                          });
                          loadAll();
                        }}
                        className="p-1.5 hover:text-[#D4AF37]"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      {track.status !== "published" ? (
                        <Button
                          variant="gold"
                          size="sm"
                          disabled={!hasStreaming}
                          onClick={async () => {
                            const r = await fetch(`/api/admin/tracks/${track.id}`, {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ status: "published" }),
                            });
                            if (!r.ok) {
                              const d = await r.json();
                              notify({ title: "Cannot publish", description: d.error, type: "error" });
                            } else {
                              notify({ title: "Track published", type: "success" });
                              loadAll();
                            }
                          }}
                        >
                          Publish
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={async () => {
                            await fetch(`/api/admin/tracks/${track.id}`, {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ status: "draft" }),
                            });
                            loadAll();
                          }}
                        >
                          Unpublish
                        </Button>
                      )}
                      <button
                        type="button"
                        title="Delete track"
                        onClick={async () => {
                          if (!confirm(`Delete "${track.title}" and its storage assets?`)) return;
                          await fetch(`/api/admin/tracks/${track.id}`, { method: "DELETE" });
                          loadAll();
                        }}
                        className="p-1.5 text-red-400 hover:text-red-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {tracks.length === 0 && (
              <tr>
                <td colSpan={7} className="p-10 text-center text-[var(--text-muted)]">
                  No tracks match the current filter. Drop audio files above to begin.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
