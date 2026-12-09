"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { Badge, Button, Input, Label, Textarea } from "@/components/ui/primitives";
import { slugify } from "@/lib/utils";
import type { StudioService } from "@/types/database";

export default function AdminServicesPage() {
  const { notify } = useToast();
  const [services, setServices] = useState<StudioService[]>([]);
  const [editing, setEditing] = useState<Partial<StudioService> | null>(null);
  const [deliverablesText, setDeliverablesText] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/services");
    if (res.ok) setServices((await res.json()).services || []);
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
    const url = isNew ? "/api/admin/services" : `/api/admin/services/${editing.id}`;
    const deliverables = deliverablesText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await fetch(url, {
      method: isNew ? "POST" : "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: editing.title,
        slug: editing.slug || slugify(editing.title || "service"),
        category: editing.category || "Music Production",
        short_summary: editing.short_summary,
        description: editing.description,
        deliverables,
        price_label: editing.price_label || null,
        show_price: Boolean(editing.show_price),
        turnaround_estimate: editing.turnaround_estimate || null,
        is_featured: editing.is_featured ?? true,
        is_visible: editing.is_visible ?? true,
        display_order: Number(editing.display_order || 0),
      }),
    });

    if (res.ok) {
      notify({ title: "Service saved", type: "success" });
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
            Studio Offerings
          </p>
          <h1 className="mt-1 font-serif-editorial text-3xl font-medium sm:text-4xl">
            Services & Pricing Visibility
          </h1>
        </div>
        <Button
          variant="gold"
          onClick={() => {
            setEditing({
              category: "Music Production",
              show_price: false,
              is_visible: true,
              is_featured: true,
            });
            setDeliverablesText("");
          }}
        >
          <Plus className="h-4 w-4" /> Add Service
        </Button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="editorial-card border-[#D4AF37] p-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <Label>Service Title *</Label>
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
              <Label>Category *</Label>
              <Input
                required
                value={editing.category || ""}
                onChange={(e) => setEditing((p) => ({ ...p, category: e.target.value }))}
              />
            </div>
            <div>
              <Label>Turnaround Estimate</Label>
              <Input
                value={editing.turnaround_estimate || ""}
                onChange={(e) => setEditing((p) => ({ ...p, turnaround_estimate: e.target.value }))}
              />
            </div>
            <div>
              <Label>Optional Price Label</Label>
              <Input
                value={editing.price_label || ""}
                onChange={(e) => setEditing((p) => ({ ...p, price_label: e.target.value }))}
                placeholder="From $..."
              />
            </div>
            <div className="flex items-center gap-4 pt-6 sm:col-span-2">
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={Boolean(editing.show_price)}
                  onChange={(e) => setEditing((p) => ({ ...p, show_price: e.target.checked }))}
                  className="accent-[#D4AF37]"
                />
                Display Price Publicly
              </label>
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={editing.is_visible ?? true}
                  onChange={(e) => setEditing((p) => ({ ...p, is_visible: e.target.checked }))}
                  className="accent-[#D4AF37]"
                />
                Visible on Public Site
              </label>
            </div>
          </div>
          <div>
            <Label>Short Summary *</Label>
            <Input
              required
              value={editing.short_summary || ""}
              onChange={(e) => setEditing((p) => ({ ...p, short_summary: e.target.value }))}
            />
          </div>
          <div>
            <Label>Full Description *</Label>
            <Textarea
              required
              value={editing.description || ""}
              onChange={(e) => setEditing((p) => ({ ...p, description: e.target.value }))}
            />
          </div>
          <div>
            <Label>Deliverables (one per line)</Label>
            <Textarea
              value={deliverablesText}
              onChange={(e) => setDeliverablesText(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <Button type="submit" variant="gold">
              Save Service
            </Button>
            <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {services.map((s) => (
          <div key={s.id} className="editorial-card p-5 space-y-2">
            <div className="flex items-center justify-between">
              <Badge variant="gold">{s.category}</Badge>
              <Badge>{s.is_visible ? "Visible" : "Hidden"}</Badge>
            </div>
            <h3 className="font-serif-editorial text-2xl">{s.title}</h3>
            <p className="text-xs text-[var(--text-secondary)]">{s.short_summary}</p>
            <div className="flex items-center justify-between pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setEditing(s);
                  setDeliverablesText((s.deliverables || []).join("\n"));
                }}
              >
                Edit Service
              </Button>
              <button
                type="button"
                onClick={async () => {
                  await fetch(`/api/admin/services/${s.id}`, { method: "DELETE" });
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
