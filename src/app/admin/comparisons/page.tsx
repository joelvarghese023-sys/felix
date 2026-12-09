"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Trash2, Upload } from "lucide-react";
import { uploadFileDirect } from "@/lib/upload-client";
import { useToast } from "@/components/ui/toast";
import { Badge, Button, Input, Label, Textarea } from "@/components/ui/primitives";
import { slugify } from "@/lib/utils";
import type { AudioComparison } from "@/types/database";

export default function AdminComparisonsPage() {
  const { notify } = useToast();
  const [comparisons, setComparisons] = useState<AudioComparison[]>([]);
  const [editing, setEditing] = useState<Partial<AudioComparison> | null>(null);
  const [uploadingSide, setUploadingSide] = useState<"before" | "after" | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/comparisons");
    if (res.ok) setComparisons((await res.json()).comparisons || []);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const handleUploadSide = async (side: "before" | "after", file: File) => {
    setUploadingSide(side);
    try {
      const res = await uploadFileDirect({
        file,
        prefixCategory: "comparison_audio",
        assetKind: "preview",
        signal: new AbortController().signal,
        onProgress: () => {},
      });
      setEditing((p) => ({
        ...p,
        ...(side === "before"
          ? { before_asset_id: res.audioAssetId }
          : { after_asset_id: res.audioAssetId }),
      }));
      notify({
        title: `${side === "before" ? "Before" : "After"} mix uploaded`,
        type: "success",
      });
    } catch (err) {
      notify({ title: "Upload error", description: (err as Error).message, type: "error" });
    }
    setUploadingSide(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const isNew = !editing.id;
    const url = isNew ? "/api/admin/comparisons" : `/api/admin/comparisons/${editing.id}`;
    const res = await fetch(url, {
      method: isNew ? "POST" : "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: editing.title,
        slug: editing.slug || slugify(editing.title || "mix-comparison"),
        artist_or_project: editing.artist_or_project,
        description: editing.description || null,
        service_category: editing.service_category || "Mixing & Mastering",
        before_label: editing.before_label || "Before (Unprocessed Mix)",
        after_label: editing.after_label || "After (Mixed & Mastered)",
        before_asset_id: editing.before_asset_id || null,
        after_asset_id: editing.after_asset_id || null,
        before_lufs: editing.before_lufs !== null && editing.before_lufs !== undefined ? Number(editing.before_lufs) : null,
        after_lufs: editing.after_lufs !== null && editing.after_lufs !== undefined ? Number(editing.after_lufs) : null,
        loudness_match_gain_db: Number(editing.loudness_match_gain_db || 0),
        is_featured: Boolean(editing.is_featured),
        status: editing.status || "draft",
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify({ title: "Save failed", description: data.error, type: "error" });
      return;
    }
    notify({ title: "Comparison saved", type: "success" });
    setEditing(null);
    load();
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent-gold)]">
            A/B Engineering Showcase
          </p>
          <h1 className="mt-1 font-serif-editorial text-3xl font-medium sm:text-4xl">
            Before & After Mix Comparisons
          </h1>
        </div>
        <Button
          variant="gold"
          onClick={() =>
            setEditing({
              service_category: "Mixing & Mastering",
              before_label: "Before (Unprocessed Mix)",
              after_label: "After (Mixed & Mastered)",
              loudness_match_gain_db: 0,
              status: "draft",
            })
          }
        >
          <Plus className="h-4 w-4" /> New A/B Showcase
        </Button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="editorial-card border-[#D4AF37] p-6 space-y-5">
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
              <Label>Artist / Project *</Label>
              <Input
                required
                value={editing.artist_or_project || ""}
                onChange={(e) => setEditing((p) => ({ ...p, artist_or_project: e.target.value }))}
              />
            </div>
            <div>
              <Label>Service Category</Label>
              <Input
                value={editing.service_category || "Mixing & Mastering"}
                onChange={(e) => setEditing((p) => ({ ...p, service_category: e.target.value }))}
              />
            </div>
            <div>
              <Label>Before Label</Label>
              <Input
                value={editing.before_label || ""}
                onChange={(e) => setEditing((p) => ({ ...p, before_label: e.target.value }))}
              />
            </div>
            <div>
              <Label>After Label</Label>
              <Input
                value={editing.after_label || ""}
                onChange={(e) => setEditing((p) => ({ ...p, after_label: e.target.value }))}
              />
            </div>
            <div>
              <Label>Loudness Match Offset (dB)</Label>
              <Input
                type="number"
                step="0.1"
                value={editing.loudness_match_gain_db ?? 0}
                onChange={(e) =>
                  setEditing((p) => ({ ...p, loudness_match_gain_db: Number(e.target.value) }))
                }
              />
            </div>
            <div>
              <Label>Before LUFS (Optional)</Label>
              <Input
                type="number"
                step="0.1"
                value={editing.before_lufs ?? ""}
                onChange={(e) =>
                  setEditing((p) => ({
                    ...p,
                    before_lufs: e.target.value ? Number(e.target.value) : null,
                  }))
                }
              />
            </div>
            <div>
              <Label>After LUFS (Optional)</Label>
              <Input
                type="number"
                step="0.1"
                value={editing.after_lufs ?? ""}
                onChange={(e) =>
                  setEditing((p) => ({
                    ...p,
                    after_lufs: e.target.value ? Number(e.target.value) : null,
                  }))
                }
              />
            </div>
            <div>
              <Label>Status</Label>
              <select
                value={editing.status || "draft"}
                onChange={(e) =>
                  setEditing((p) => ({
                    ...p,
                    status: e.target.value as AudioComparison["status"],
                  }))
                }
                className="flex h-10 w-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>

          {/* Direct A/B Audio Uploads */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border border-[var(--border-subtle)] p-4">
            <div>
              <Label>A · Unprocessed / Before Stream (MP3/M4A/AAC)</Label>
              <label className="inline-flex cursor-pointer items-center gap-2 border border-[var(--border-gold)] px-4 py-2 text-xs text-[#D4AF37]">
                <Upload className="h-3.5 w-3.5" />
                {uploadingSide === "before"
                  ? "Uploading Before..."
                  : editing.before_asset_id
                    ? "Replace Before Audio"
                    : "Upload Before Audio"}
                <input
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUploadSide("before", f);
                  }}
                />
              </label>
              {editing.before_asset_id && (
                <p className="mt-1 font-mono text-[11px] text-emerald-400">
                  Ready ({editing.before_asset_id.slice(0, 8)})
                </p>
              )}
            </div>

            <div>
              <Label>B · Mixed & Mastered / After Stream (MP3/M4A/AAC)</Label>
              <label className="inline-flex cursor-pointer items-center gap-2 border border-[var(--border-gold)] px-4 py-2 text-xs text-[#D4AF37]">
                <Upload className="h-3.5 w-3.5" />
                {uploadingSide === "after"
                  ? "Uploading After..."
                  : editing.after_asset_id
                    ? "Replace After Audio"
                    : "Upload After Audio"}
                <input
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUploadSide("after", f);
                  }}
                />
              </label>
              {editing.after_asset_id && (
                <p className="mt-1 font-mono text-[11px] text-emerald-400">
                  Ready ({editing.after_asset_id.slice(0, 8)})
                </p>
              )}
            </div>
          </div>

          <div>
            <Label>Engineering Notes</Label>
            <Textarea
              value={editing.description || ""}
              onChange={(e) => setEditing((p) => ({ ...p, description: e.target.value }))}
            />
          </div>

          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={Boolean(editing.is_featured)}
                onChange={(e) => setEditing((p) => ({ ...p, is_featured: e.target.checked }))}
                className="accent-[#D4AF37]"
              />
              Feature on Homepage
            </label>
            <Button type="submit" variant="gold">
              Save Comparison
            </Button>
            <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {comparisons.map((c) => (
          <div key={c.id} className="editorial-card p-5 space-y-2">
            <div className="flex items-center justify-between">
              <Badge variant="gold">{c.service_category}</Badge>
              <Badge>{c.status}</Badge>
            </div>
            <h3 className="font-serif-editorial text-2xl">{c.title}</h3>
            <p className="text-xs text-[var(--text-muted)]">{c.artist_or_project}</p>
            <div className="flex items-center justify-between pt-2">
              <Button variant="outline" size="sm" onClick={() => setEditing(c)}>
                Edit
              </Button>
              <button
                type="button"
                onClick={async () => {
                  await fetch(`/api/admin/comparisons/${c.id}`, { method: "DELETE" });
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
