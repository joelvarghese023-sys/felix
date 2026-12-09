"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Image as ImageIcon, Plus, Trash2 } from "lucide-react";
import { uploadFileDirect } from "@/lib/upload-client";
import { useToast } from "@/components/ui/toast";
import { Badge, Button, Input, Label, Textarea } from "@/components/ui/primitives";
import { slugify } from "@/lib/utils";
import type { ProductionCredit, Track } from "@/types/database";

export default function AdminCreditsPage() {
  const { notify } = useToast();
  const [credits, setCredits] = useState<ProductionCredit[]>([]);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [editing, setEditing] = useState<Partial<ProductionCredit> | null>(null);
  const [rolesInput, setRolesInput] = useState("Music Production, Mixing");

  const load = useCallback(async () => {
    const [cRes, tRes] = await Promise.all([fetch("/api/admin/credits"), fetch("/api/admin/tracks")]);
    if (cRes.ok) setCredits((await cRes.json()).credits || []);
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
    const url = isNew ? "/api/admin/credits" : `/api/admin/credits/${editing.id}`;
    const roles = rolesInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await fetch(url, {
      method: isNew ? "POST" : "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        project_title: editing.project_title,
        slug: editing.slug || slugify(editing.project_title || "credit"),
        artist_name: editing.artist_name,
        release_year: editing.release_year ? Number(editing.release_year) : null,
        credit_roles: roles.length > 0 ? roles : ["Music Production"],
        description: editing.description || null,
        artwork_url: editing.artwork_url || null,
        related_track_id: editing.related_track_id || null,
        external_url: editing.external_url || "",
        is_featured: Boolean(editing.is_featured),
        status: editing.status || "published",
      }),
    });

    if (res.ok) {
      notify({ title: "Production credit saved", type: "success" });
      setEditing(null);
      load();
    } else {
      const d = await res.json();
      notify({ title: "Error", description: d.error, type: "error" });
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent-gold)]">
            Portfolio Credits
          </p>
          <h1 className="mt-1 font-serif-editorial text-3xl font-medium sm:text-4xl">
            Production Credits
          </h1>
        </div>
        <Button
          variant="gold"
          onClick={() => {
            setEditing({ status: "published", release_year: new Date().getFullYear() });
            setRolesInput("Music Production, Mixing");
          }}
        >
          <Plus className="h-4 w-4" /> Add Credit
        </Button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="editorial-card border-[#D4AF37] p-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <Label>Project Title *</Label>
              <Input
                required
                value={editing.project_title || ""}
                onChange={(e) =>
                  setEditing((p) => ({
                    ...p,
                    project_title: e.target.value,
                    slug: p?.id ? p.slug : slugify(e.target.value),
                  }))
                }
              />
            </div>
            <div>
              <Label>Artist / Client *</Label>
              <Input
                required
                value={editing.artist_name || ""}
                onChange={(e) => setEditing((p) => ({ ...p, artist_name: e.target.value }))}
              />
            </div>
            <div>
              <Label>Year</Label>
              <Input
                type="number"
                value={editing.release_year ?? ""}
                onChange={(e) =>
                  setEditing((p) => ({
                    ...p,
                    release_year: e.target.value ? Number(e.target.value) : null,
                  }))
                }
              />
            </div>
            <div className="sm:col-span-2">
              <Label>Credit Roles (comma-separated) *</Label>
              <Input
                required
                value={rolesInput}
                onChange={(e) => setRolesInput(e.target.value)}
                placeholder="Music Production, Composition, Mixing, Mastering"
              />
            </div>
            <div>
              <Label>Linked Catalogue Track</Label>
              <select
                value={editing.related_track_id || ""}
                onChange={(e) =>
                  setEditing((p) => ({ ...p, related_track_id: e.target.value || null }))
                }
                className="flex h-10 w-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs"
              >
                <option value="">None</option>
                {tracks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label>External Link</Label>
              <Input
                type="url"
                value={editing.external_url || ""}
                onChange={(e) => setEditing((p) => ({ ...p, external_url: e.target.value }))}
                placeholder="https://..."
              />
            </div>
            <div>
              <Label>Status</Label>
              <select
                value={editing.status || "published"}
                onChange={(e) =>
                  setEditing((p) => ({ ...p, status: e.target.value as ProductionCredit["status"] }))
                }
                className="flex h-10 w-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <div className="flex items-center gap-4 pt-5">
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={Boolean(editing.is_featured)}
                  onChange={(e) => setEditing((p) => ({ ...p, is_featured: e.target.checked }))}
                  className="accent-[#D4AF37]"
                />
                Featured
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
                    setEditing((p) => ({ ...p, artwork_url: up.publicUrl }));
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

          <div className="flex gap-2">
            <Button type="submit" variant="gold">
              Save Credit
            </Button>
            <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {credits.map((c) => (
          <div key={c.id} className="editorial-card p-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[var(--accent-gold)]">{c.credit_roles.join(" · ")}</span>
              <Badge>{c.status}</Badge>
            </div>
            <h3 className="font-serif-editorial text-2xl">{c.project_title}</h3>
            <p className="text-xs text-[var(--text-muted)]">
              {c.artist_name} · {c.release_year || "—"}
            </p>
            <div className="flex items-center justify-between pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setEditing(c);
                  setRolesInput(c.credit_roles.join(", "));
                }}
              >
                Edit
              </Button>
              <button
                type="button"
                onClick={async () => {
                  await fetch(`/api/admin/credits/${c.id}`, { method: "DELETE" });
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
