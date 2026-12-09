"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Image as ImageIcon, Plus, Save, Trash2 } from "lucide-react";
import { uploadFileDirect } from "@/lib/upload-client";
import { useToast } from "@/components/ui/toast";
import { Button, Input, Label, Textarea } from "@/components/ui/primitives";
import type { ArtistSettings, SocialLink, WebsiteSection } from "@/types/database";

export default function AdminContentPage() {
  const { notify } = useToast();
  const [settings, setSettings] = useState<ArtistSettings | null>(null);
  const [sections, setSections] = useState<WebsiteSection[]>([]);
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>([]);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/content");
    if (res.ok) {
      const data = await res.json();
      setSettings(data.settings);
      setSections(data.sections || []);
      setSocialLinks(data.socialLinks || []);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    const res = await fetch("/api/admin/content", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        settings: {
          artist_name: settings.artist_name,
          wordmark_text: settings.wordmark_text,
          tagline: settings.tagline,
          logo_url: settings.logo_url,
          hero_image_url: settings.hero_image_url,
          profile_image_url: settings.profile_image_url,
          short_bio: settings.short_bio,
          full_bio: settings.full_bio,
          musical_background: settings.musical_background,
          production_philosophy: settings.production_philosophy,
          genres_influences: settings.genres_influences,
          experience_summary: settings.experience_summary,
          contact_email: settings.contact_email,
          location_label: settings.location_label,
          availability_label: settings.availability_label,
          seo_title: settings.seo_title,
          seo_description: settings.seo_description,
          footer_text: settings.footer_text,
          copyright_notice: settings.copyright_notice,
          accent_color: settings.accent_color,
          secondary_accent_color: settings.secondary_accent_color,
          storage_quota_bytes: Number(settings.storage_quota_bytes),
          storage_warning_threshold_pct: Number(settings.storage_warning_threshold_pct),
          max_upload_bytes: Number(settings.max_upload_bytes),
          featured_section_visibility: settings.featured_section_visibility,
        },
        achievements: settings.achievements || [],
        studio_photos: settings.studio_photos || [],
        sections,
        socialLinks,
      }),
    });
    setSaving(false);
    if (res.ok) {
      notify({ title: "Website content & branding updated", type: "success" });
    } else {
      const d = await res.json();
      notify({ title: "Save failed", description: d.error, type: "error" });
    }
  };

  const handleImageUpload = async (field: "hero_image_url" | "profile_image_url" | "logo_url", file: File) => {
    try {
      const up = await uploadFileDirect({
        file,
        prefixCategory: "artist_photo",
        signal: new AbortController().signal,
        onProgress: () => {},
      });
      setSettings((s) => (s ? { ...s, [field]: up.publicUrl } : s));
      notify({ title: "Image uploaded", description: "Click Save Changes to apply live.", type: "success" });
    } catch (err) {
      notify({ title: "Upload failed", description: (err as Error).message, type: "error" });
    }
  };

  if (!settings) {
    return <p className="text-sm text-[var(--text-muted)]">Loading editorial settings...</p>;
  }

  return (
    <form onSubmit={handleSaveAll} className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent-gold)]">
            No-Code CMS
          </p>
          <h1 className="mt-1 font-serif-editorial text-3xl font-medium sm:text-4xl">
            Website Content, Branding & SEO
          </h1>
        </div>
        <Button type="submit" variant="gold" disabled={saving}>
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Save All Changes"}
        </Button>
      </div>

      {/* Brand Identity & Visuals */}
      <section className="editorial-card p-6 space-y-5">
        <h2 className="font-serif-editorial text-2xl font-medium">Brand Identity & Hero Visuals</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <Label>Artist Name</Label>
            <Input
              value={settings.artist_name}
              onChange={(e) => setSettings({ ...settings, artist_name: e.target.value })}
            />
          </div>
          <div>
            <Label>Wordmark Text</Label>
            <Input
              value={settings.wordmark_text}
              onChange={(e) => setSettings({ ...settings, wordmark_text: e.target.value })}
            />
          </div>
          <div>
            <Label>Tagline</Label>
            <Input
              value={settings.tagline}
              onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
            />
          </div>
          <div>
            <Label>Accent Color (Hex)</Label>
            <Input
              value={settings.accent_color}
              onChange={(e) => setSettings({ ...settings, accent_color: e.target.value })}
            />
          </div>
          <div>
            <Label>Secondary Gold (Hex)</Label>
            <Input
              value={settings.secondary_accent_color}
              onChange={(e) => setSettings({ ...settings, secondary_accent_color: e.target.value })}
            />
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 border border-[var(--border-gold)] px-3 py-2 text-xs text-[#D4AF37]">
              <ImageIcon className="h-3.5 w-3.5" /> Hero Image
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleImageUpload("hero_image_url", f);
                }}
              />
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 border border-[var(--border-gold)] px-3 py-2 text-xs text-[#D4AF37]">
              <ImageIcon className="h-3.5 w-3.5" /> Profile Photo
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleImageUpload("profile_image_url", f);
                }}
              />
            </label>
          </div>
        </div>
      </section>

      {/* Biography & About Sections */}
      <section className="editorial-card p-6 space-y-4">
        <h2 className="font-serif-editorial text-2xl font-medium">Biography & Studio Ethos</h2>
        <div>
          <Label>Short Homepage Bio</Label>
          <Textarea
            value={settings.short_bio}
            onChange={(e) => setSettings({ ...settings, short_bio: e.target.value })}
          />
        </div>
        <div>
          <Label>Full Biography (/about)</Label>
          <Textarea
            rows={4}
            value={settings.full_bio}
            onChange={(e) => setSettings({ ...settings, full_bio: e.target.value })}
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label>Musical Background</Label>
            <Textarea
              value={settings.musical_background}
              onChange={(e) => setSettings({ ...settings, musical_background: e.target.value })}
            />
          </div>
          <div>
            <Label>Production Philosophy</Label>
            <Textarea
              value={settings.production_philosophy}
              onChange={(e) => setSettings({ ...settings, production_philosophy: e.target.value })}
            />
          </div>
          <div>
            <Label>Genres & Influences</Label>
            <Input
              value={settings.genres_influences}
              onChange={(e) => setSettings({ ...settings, genres_influences: e.target.value })}
            />
          </div>
          <div>
            <Label>Experience Summary</Label>
            <Input
              value={settings.experience_summary}
              onChange={(e) => setSettings({ ...settings, experience_summary: e.target.value })}
            />
          </div>
        </div>
      </section>

      {/* Homepage Section Visibility */}
      <section className="editorial-card p-6 space-y-4">
        <h2 className="font-serif-editorial text-2xl font-medium">Homepage Section Visibility</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
          {Object.entries(settings.featured_section_visibility || {}).map(([key, visible]) => (
            <label key={key} className="flex items-center gap-2 border border-[var(--border-subtle)] p-3">
              <input
                type="checkbox"
                checked={Boolean(visible)}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    featured_section_visibility: {
                      ...settings.featured_section_visibility,
                      [key]: e.target.checked,
                    },
                  })
                }
                className="accent-[#D4AF37]"
              />
              <span className="capitalize">{key}</span>
            </label>
          ))}
        </div>
      </section>

      {/* Contact, SEO & Footer */}
      <section className="editorial-card p-6 space-y-4">
        <h2 className="font-serif-editorial text-2xl font-medium">Contact, SEO & Footer</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <Label>Contact Email</Label>
            <Input
              type="email"
              value={settings.contact_email}
              onChange={(e) => setSettings({ ...settings, contact_email: e.target.value })}
            />
          </div>
          <div>
            <Label>Location Label</Label>
            <Input
              value={settings.location_label}
              onChange={(e) => setSettings({ ...settings, location_label: e.target.value })}
            />
          </div>
          <div>
            <Label>Availability Notice</Label>
            <Input
              value={settings.availability_label}
              onChange={(e) => setSettings({ ...settings, availability_label: e.target.value })}
            />
          </div>
          <div>
            <Label>SEO Title</Label>
            <Input
              value={settings.seo_title}
              onChange={(e) => setSettings({ ...settings, seo_title: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <Label>SEO Meta Description</Label>
            <Input
              value={settings.seo_description}
              onChange={(e) => setSettings({ ...settings, seo_description: e.target.value })}
            />
          </div>
          <div>
            <Label>Footer Tagline</Label>
            <Input
              value={settings.footer_text}
              onChange={(e) => setSettings({ ...settings, footer_text: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <Label>Copyright Notice</Label>
            <Input
              value={settings.copyright_notice}
              onChange={(e) => setSettings({ ...settings, copyright_notice: e.target.value })}
            />
          </div>
        </div>
      </section>

      {/* Social Media Links */}
      <section className="editorial-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif-editorial text-2xl font-medium">Social Media Profiles</h2>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setSocialLinks((prev) => [
                ...prev,
                {
                  id: crypto.randomUUID(),
                  platform: "Spotify",
                  label: "Spotify",
                  url: "https://open.spotify.com",
                  icon_name: "disc",
                  is_visible: true,
                  display_order: prev.length + 1,
                },
              ])
            }
          >
            <Plus className="h-3.5 w-3.5" /> Add Link
          </Button>
        </div>

        <div className="space-y-2">
          {socialLinks.map((soc, idx) => (
            <div key={soc.id || idx} className="grid grid-cols-1 gap-2 sm:grid-cols-12 items-center">
              <Input
                className="sm:col-span-3"
                value={soc.platform}
                placeholder="Platform"
                onChange={(e) =>
                  setSocialLinks((list) =>
                    list.map((item, i) => (i === idx ? { ...item, platform: e.target.value } : item))
                  )
                }
              />
              <Input
                className="sm:col-span-3"
                value={soc.label}
                placeholder="Label"
                onChange={(e) =>
                  setSocialLinks((list) =>
                    list.map((item, i) => (i === idx ? { ...item, label: e.target.value } : item))
                  )
                }
              />
              <Input
                className="sm:col-span-5"
                value={soc.url}
                placeholder="https://..."
                onChange={(e) =>
                  setSocialLinks((list) =>
                    list.map((item, i) => (i === idx ? { ...item, url: e.target.value } : item))
                  )
                }
              />
              <button
                type="button"
                onClick={() => setSocialLinks((list) => list.filter((_, i) => i !== idx))}
                className="p-2 text-red-400"
                aria-label="Remove social link"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </section>
    </form>
  );
}
