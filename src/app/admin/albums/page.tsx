"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Image as ImageIcon, Plus, Trash2 } from "lucide-react";
import { uploadFileDirect } from "@/lib/upload-client";
import { useToast } from "@/components/ui/toast";
import { Badge, Button, Input, Label, Textarea } from "@/components/ui/primitives";
import { slugify } from "@/lib/utils";
import type { Album, Track } from "@/types/database";

export default function AdminAlbumsPage() {
  const { notify } = useToast();
  const [albums, setAlbums] = useState<Album[]>([]);
  const [allTracks, setAllTracks] = useState<Track[]>([]);
  const [editing, setEditing] = useState<Partial<Album> | null>(null);
  const [selectedTracks, setSelectedTracks] = useState<string[]>([]);

  const load = useCallback(async () => {
    const [aRes, tRes] = await Promise.all([fetch("/api/admin/albums"), fetch("/api/admin/tracks")]);
    if (aRes.ok) setAlbums((await aRes.json()).albums || []);
    if (tRes.ok) setAllTracks((await tRes.json()).tracks || []);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const startEdit = (album: Album) => {
    setEditing(album);
    const ordered = [...(album.tracks || [])]
      .sort((a, b) => a.track_order - b.track_order)
      .map((t) => t.id);
    setSelectedTracks(ordered);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const isNew = !editing.id;
    const url = isNew ? "/api/admin/albums" : `/api/admin/albums/${editing.id}`;
    const res = await fetch(url, {
      method: isNew ? "POST" : "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: editing.title,
        slug: editing.slug || slugify(editing.title || "release"),
        release_type: editing.release_type || "album",
        artist_name: editing.artist_name || "musicbyfelix",
        cover_image_url: editing.cover_image_url || null,
        cover_storage_object_id: editing.cover_storage_object_id || null,
        description: editing.description || null,
        release_date: editing.release_date || null,
        genre: editing.genre || null,
        is_featured: Boolean(editing.is_featured),
        status: editing.status || "draft",
        ...(!isNew ? { orderedTrackIds: selectedTracks } : {}),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify({ title: "Save failed", description: data.error, type: "error" });
      return;
    }
    notify({ title: isNew ? "Release created" : "Release updated", type: "success" });
    setEditing(null);
    load();
  };

  const handleCoverUpload = async (file: File) => {
    try {
      const res = await uploadFileDirect({
        file,
        prefixCategory: "artwork",
        signal: new AbortController().signal,
        onProgress: () => {},
      });
      setEditing((p) => ({
        ...p,
        cover_image_url: res.publicUrl,
        cover_storage_object_id: res.storageObjectId,
      }));
      notify({ title: "Cover artwork uploaded", type: "success" });
    } catch (err) {
      notify({ title: "Upload error", description: (err as Error).message, type: "error" });
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent-gold)]">
            Discography Management
          </p>
          <h1 className="mt-1 font-serif-editorial text-3xl font-medium sm:text-4xl">
            Albums, EPs & Singles
          </h1>
        </div>
        <Button
          variant="gold"
          onClick={() => {
            setEditing({ release_type: "album", artist_name: "musicbyfelix", status: "draft" });
            setSelectedTracks([]);
          }}
        >
          <Plus className="h-4 w-4" /> New Release
        </Button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="editorial-card border-[#D4AF37] p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-serif-editorial text-2xl font-medium">
              {editing.id ? `Edit: ${editing.title}` : "Create Release"}
            </h2>
            <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(null)}>
              Cancel
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <Label>Title *</Label>
              <Input
                required
                value={editing.title || ""}
                onChange={(e) =>
                  setEditing((p) => ({
                    ...p,
                    title: e.target.value,
                    slug: p?.id ? p.slug : slugify(e.target.value),
                  }))
                }
              />
            </div>
            <div>
              <Label>Slug *</Label>
              <Input
                required
                value={editing.slug || ""}
                onChange={(e) => setEditing((p) => ({ ...p, slug: slugify(e.target.value) }))}
              />
            </div>
            <div>
              <Label>Type</Label>
              <select
                value={editing.release_type || "album"}
                onChange={(e) =>
                  setEditing((p) => ({
                    ...p,
                    release_type: e.target.value as Album["release_type"],
                  }))
                }
                className="flex h-10 w-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
              >
                <option value="single">Single</option>
                <option value="ep">EP</option>
                <option value="album">Album</option>
                <option value="compilation">Compilation</option>
              </select>
            </div>
            <div>
              <Label>Artist</Label>
              <Input
                value={editing.artist_name || "musicbyfelix"}
                onChange={(e) => setEditing((p) => ({ ...p, artist_name: e.target.value }))}
              />
            </div>
            <div>
              <Label>Genre</Label>
              <Input
                value={editing.genre || ""}
                onChange={(e) => setEditing((p) => ({ ...p, genre: e.target.value }))}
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
              <Label>Status</Label>
              <select
                value={editing.status || "draft"}
                onChange={(e) =>
                  setEditing((p) => ({ ...p, status: e.target.value as Album["status"] }))
                }
                className="flex h-10 w-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <div className="flex items-center gap-2 pt-6">
              <input
                id="alb-feat"
                type="checkbox"
                checked={Boolean(editing.is_featured)}
                onChange={(e) => setEditing((p) => ({ ...p, is_featured: e.target.checked }))}
                className="accent-[#D4AF37]"
              />
              <label htmlFor="alb-feat" className="text-xs">
                Featured Release
              </label>
            </div>
            <div className="pt-5">
              <label className="inline-flex cursor-pointer items-center gap-2 border border-[var(--border-gold)] px-4 py-2 text-xs text-[#D4AF37]">
                <ImageIcon className="h-4 w-4" />
                Upload Cover Art
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleCoverUpload(f);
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
              <Label>Assign & Reorder Tracks</Label>
              <div className="flex gap-2">
                <select
                  aria-label="Add track to album"
                  onChange={(e) => {
                    const tid = e.target.value;
                    if (tid && !selectedTracks.includes(tid)) {
                      setSelectedTracks((p) => [...p, tid]);
                    }
                    e.target.value = "";
                  }}
                  className="h-9 flex-1 border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs"
                >
                  <option value="">Add a track to this release...</option>
                  {allTracks
                    .filter((t) => !selectedTracks.includes(t.id))
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title} ({t.status})
                      </option>
                    ))}
                </select>
              </div>
              <ul className="space-y-1.5">
                {selectedTracks.map((tid, idx) => {
                  const t = allTracks.find((x) => x.id === tid);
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
                            const copy = [...selectedTracks];
                            const [m] = copy.splice(idx, 1);
                            if (m) copy.splice(idx - 1, 0, m);
                            setSelectedTracks(copy);
                          }}
                          className="p-1 disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === selectedTracks.length - 1}
                          onClick={() => {
                            const copy = [...selectedTracks];
                            const [m] = copy.splice(idx, 1);
                            if (m) copy.splice(idx + 1, 0, m);
                            setSelectedTracks(copy);
                          }}
                          className="p-1 disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedTracks((p) => p.filter((x) => x !== tid))}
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

          <Button type="submit" variant="gold">
            Save Release
          </Button>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {albums.map((a) => (
          <div key={a.id} className="editorial-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <Badge variant="gold">{a.release_type}</Badge>
              <Badge>{a.status}</Badge>
            </div>
            <h3 className="font-serif-editorial text-2xl font-medium">{a.title}</h3>
            <p className="text-xs text-[var(--text-muted)]">
              {(a.tracks || []).length} track(s) · {a.release_date || "No release date"}
            </p>
            <div className="flex items-center justify-between pt-2">
              <Button variant="outline" size="sm" onClick={() => startEdit(a)}>
                Edit & Order Tracks
              </Button>
              <button
                type="button"
                onClick={async () => {
                  if (!confirm(`Delete "${a.title}"?`)) return;
                  await fetch(`/api/admin/albums/${a.id}`, { method: "DELETE" });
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
