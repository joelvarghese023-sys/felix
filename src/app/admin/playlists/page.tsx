"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Image as ImageIcon, Plus, Trash2 } from "lucide-react";
import { uploadFileDirect } from "@/lib/upload-client";
import { useToast } from "@/components/ui/toast";
import { Badge, Button, Input, Label, Textarea } from "@/components/ui/primitives";
import type { Playlist, Track } from "@/types/database";

interface AdminPlaylistRow extends Playlist {
  playlist_tracks?: Array<{ id: string; position: number; track_id: string }>;
}

export default function AdminPlaylistsPage() {
  const { notify } = useToast();
  const [playlists, setPlaylists] = useState<AdminPlaylistRow[]>([]);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [editing, setEditing] = useState<Partial<AdminPlaylistRow> | null>(null);
  const [orderedTrackIds, setOrderedTrackIds] = useState<string[]>([]);

  const load = useCallback(async () => {
    const [pRes, tRes] = await Promise.all([fetch("/api/admin/playlists"), fetch("/api/admin/tracks")]);
    if (pRes.ok) setPlaylists((await pRes.json()).playlists || []);
    if (tRes.ok) setTracks((await tRes.json()).tracks || []);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const isNew = !editing.id;
    const url = isNew ? "/api/admin/playlists" : `/api/admin/playlists/${editing.id}`;
    const res = await fetch(url, {
      method: isNew ? "POST" : "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: editing.title,
        description: editing.description || null,
        cover_image_url: editing.cover_image_url || null,
        is_public: editing.is_public ?? true,
        is_editorial: true,
        is_featured: Boolean(editing.is_featured),
        status: editing.status || "published",
        ...(!isNew ? { orderedTrackIds } : {}),
      }),
    });
    if (res.ok) {
      notify({ title: "Playlist saved", type: "success" });
      setEditing(null);
      load();
    } else {
      const d = await res.json();
      notify({ title: "Save failed", description: d.error, type: "error" });
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent-gold)]">
            Curation
          </p>
          <h1 className="mt-1 font-serif-editorial text-3xl font-medium sm:text-4xl">
            Editorial Playlists
          </h1>
        </div>
        <Button
          variant="gold"
          onClick={() => {
            setEditing({ title: "", is_public: true, status: "published" });
            setOrderedTrackIds([]);
          }}
        >
          <Plus className="h-4 w-4" /> Create Playlist
        </Button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="editorial-card border-[#D4AF37] p-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label>Title *</Label>
              <Input
                required
                value={editing.title || ""}
                onChange={(e) => setEditing((p) => ({ ...p, title: e.target.value }))}
              />
            </div>
            <div className="flex flex-wrap items-center gap-4 pt-6">
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={editing.is_public ?? true}
                  onChange={(e) => setEditing((p) => ({ ...p, is_public: e.target.checked }))}
                  className="accent-[#D4AF37]"
                />
                Publicly Visible
              </label>
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={Boolean(editing.is_featured)}
                  onChange={(e) => setEditing((p) => ({ ...p, is_featured: e.target.checked }))}
                  className="accent-[#D4AF37]"
                />
                Featured on Homepage
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 border border-[var(--border-gold)] px-3 py-1.5 text-xs text-[#D4AF37]">
                <ImageIcon className="h-3.5 w-3.5" /> Artwork
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const up = await uploadFileDirect({
                      file: f,
                      prefixCategory: "artwork",
                      signal: new AbortController().signal,
                      onProgress: () => {},
                    });
                    setEditing((p) => ({ ...p, cover_image_url: up.publicUrl }));
                  }}
                />
              </label>
            </div>
          </div>

          <div>
            <Label>Description</Label>
            <Textarea
              value={editing.description || ""}
              onChange={(e) => setEditing((p) => ({ ...p, description: e.target.value }))}
            />
          </div>

          {editing.id && (
            <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
              <Label>Tracks Sequence</Label>
              <select
                onChange={(e) => {
                  const id = e.target.value;
                  if (id && !orderedTrackIds.includes(id)) {
                    setOrderedTrackIds((p) => [...p, id]);
                  }
                  e.target.value = "";
                }}
                className="h-9 w-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs"
              >
                <option value="">Add track to playlist...</option>
                {tracks
                  .filter((t) => !orderedTrackIds.includes(t.id))
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title} — {t.artist_name}
                    </option>
                  ))}
              </select>
              <ul className="space-y-1.5">
                {orderedTrackIds.map((tid, idx) => {
                  const t = tracks.find((x) => x.id === tid);
                  return (
                    <li key={tid} className="flex items-center justify-between border border-[var(--border-subtle)] px-3 py-2 text-xs">
                      <span>
                        {idx + 1}. {t?.title || tid}
                      </span>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => {
                            const c = [...orderedTrackIds];
                            const [m] = c.splice(idx, 1);
                            if (m) c.splice(idx - 1, 0, m);
                            setOrderedTrackIds(c);
                          }}
                          className="p-1"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === orderedTrackIds.length - 1}
                          onClick={() => {
                            const c = [...orderedTrackIds];
                            const [m] = c.splice(idx, 1);
                            if (m) c.splice(idx + 1, 0, m);
                            setOrderedTrackIds(c);
                          }}
                          className="p-1"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setOrderedTrackIds((p) => p.filter((x) => x !== tid))}
                          className="p-1 text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <div className="flex gap-2">
            <Button type="submit" variant="gold">
              Save Playlist
            </Button>
            <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {playlists.map((pl) => (
          <div key={pl.id} className="editorial-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <Badge variant={pl.is_editorial ? "gold" : "default"}>
                {pl.is_editorial ? "Editorial" : "Listener"}
              </Badge>
              <Badge>{pl.is_public ? "Public" : "Private"}</Badge>
            </div>
            <h3 className="font-serif-editorial text-2xl">{pl.title}</h3>
            <p className="text-xs text-[var(--text-muted)]">
              {(pl.playlist_tracks || []).length} tracks
            </p>
            <div className="flex items-center justify-between pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setEditing(pl);
                  setOrderedTrackIds(
                    [...(pl.playlist_tracks || [])]
                      .sort((a, b) => a.position - b.position)
                      .map((x) => x.track_id)
                  );
                }}
              >
                Manage Tracks
              </Button>
              <button
                type="button"
                onClick={async () => {
                  await fetch(`/api/admin/playlists/${pl.id}`, { method: "DELETE" });
                  load();
                }}
                className="p-1.5 text-red-400"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
