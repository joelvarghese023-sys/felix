import { z } from "zod";

export const bookingEnquirySchema = z.object({
  full_name: z.string().trim().min(2, "Please enter your full name").max(120),
  email: z.string().trim().email("Please enter a valid email address").max(180),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  service_required: z.string().trim().min(2, "Please select a service").max(120),
  project_description: z
    .string()
    .trim()
    .min(15, "Please describe your project (at least 15 characters)")
    .max(4000),
  estimated_budget: z.string().trim().max(120).optional().or(z.literal("")),
  preferred_completion_date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format")
    .optional()
    .or(z.literal("")),
  reference_link: z
    .string()
    .trim()
    .url("Reference link must be a valid URL starting with http:// or https://")
    .optional()
    .or(z.literal("")),
  consent_given: z.literal(true, {
    error: "You must consent to storing your enquiry details so Felix can reply.",
  }),
  // Anti-spam fields
  website_hp: z.string().max(0).optional().or(z.literal("")),
  form_started_at: z.number().optional(),
});

export const trackInputSchema = z.object({
  title: z.string().trim().min(1, "Track title is required").max(160),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens only"),
  artist_name: z.string().trim().min(1).max(120).default("musicbyfelix"),
  featured_artists: z.array(z.string().trim().max(100)).default([]),
  composer: z.string().trim().max(120).optional().nullable(),
  producer: z.string().trim().max(120).optional().nullable(),
  mixing_engineer: z.string().trim().max(120).optional().nullable(),
  mastering_engineer: z.string().trim().max(120).optional().nullable(),
  primary_genre: z.string().trim().max(80).optional().nullable(),
  subgenre: z.string().trim().max(80).optional().nullable(),
  mood: z.string().trim().max(80).optional().nullable(),
  bpm: z.number().int().min(1).max(399).optional().nullable(),
  musical_key: z.string().trim().max(24).optional().nullable(),
  release_date: z.string().trim().optional().nullable(),
  description: z.string().trim().max(4000).optional().nullable(),
  copyright_info: z.string().trim().max(300).optional().nullable(),
  isrc: z.string().trim().max(32).optional().nullable(),
  album_id: z.string().uuid().optional().nullable(),
  track_order: z.number().int().min(1).max(999).default(1),
  duration_seconds: z.number().min(0).default(0),
  artwork_url: z.string().trim().optional().nullable(),
  artwork_storage_object_id: z.string().uuid().optional().nullable(),
  external_links: z.record(z.string(), z.string()).default({}),
  is_featured: z.boolean().default(false),
  visibility: z.enum(["public", "unlisted", "private"]).default("public"),
  status: z.enum(["draft", "processing", "ready", "published", "failed", "archived"]).default("draft"),
});

export const albumInputSchema = z.object({
  title: z.string().trim().min(1, "Album title is required").max(160),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .regex(/^[a-z0-9-]+$/),
  release_type: z.enum(["single", "ep", "album", "compilation"]).default("album"),
  artist_name: z.string().trim().min(1).max(120).default("musicbyfelix"),
  cover_image_url: z.string().trim().optional().nullable(),
  cover_storage_object_id: z.string().uuid().optional().nullable(),
  description: z.string().trim().max(4000).optional().nullable(),
  release_date: z.string().trim().optional().nullable(),
  genre: z.string().trim().max(80).optional().nullable(),
  is_featured: z.boolean().default(false),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
});

export const playlistInputSchema = z.object({
  title: z.string().trim().min(1, "Playlist title is required").max(160),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  description: z.string().trim().max(2000).optional().nullable(),
  cover_image_url: z.string().trim().optional().nullable(),
  is_public: z.boolean().default(false),
  is_editorial: z.boolean().default(false),
  is_featured: z.boolean().default(false),
  status: z.enum(["draft", "published", "archived"]).default("published"),
});

export const creditInputSchema = z.object({
  project_title: z.string().trim().min(1).max(160),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .regex(/^[a-z0-9-]+$/),
  artist_name: z.string().trim().min(1).max(160),
  release_year: z.number().int().min(1950).max(2100).optional().nullable(),
  credit_roles: z.array(z.string().trim().min(1).max(60)).min(1),
  description: z.string().trim().max(3000).optional().nullable(),
  artwork_url: z.string().trim().optional().nullable(),
  related_track_id: z.string().uuid().optional().nullable(),
  external_url: z.string().trim().url().optional().nullable().or(z.literal("")),
  is_featured: z.boolean().default(false),
  display_order: z.number().int().min(0).default(0),
  status: z.enum(["draft", "published", "archived"]).default("published"),
});

export const comparisonInputSchema = z.object({
  title: z.string().trim().min(1).max(160),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .regex(/^[a-z0-9-]+$/),
  artist_or_project: z.string().trim().min(1).max(160),
  description: z.string().trim().max(3000).optional().nullable(),
  service_category: z.string().trim().min(1).max(80).default("Mixing & Mastering"),
  before_label: z.string().trim().min(1).max(80).default("Before (Raw Mix)"),
  after_label: z.string().trim().min(1).max(80).default("After (Mastered)"),
  before_asset_id: z.string().uuid().optional().nullable(),
  after_asset_id: z.string().uuid().optional().nullable(),
  before_lufs: z.number().min(-70).max(0).optional().nullable(),
  after_lufs: z.number().min(-70).max(0).optional().nullable(),
  loudness_match_gain_db: z.number().min(-24).max(24).default(0),
  is_featured: z.boolean().default(false),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
  display_order: z.number().int().min(0).default(0),
});

export const serviceInputSchema = z.object({
  title: z.string().trim().min(1).max(120),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .regex(/^[a-z0-9-]+$/),
  category: z.string().trim().min(1).max(80),
  short_summary: z.string().trim().min(5).max(300),
  description: z.string().trim().min(10).max(4000),
  deliverables: z.array(z.string().trim().min(1).max(160)).default([]),
  price_label: z.string().trim().max(120).optional().nullable(),
  show_price: z.boolean().default(false),
  turnaround_estimate: z.string().trim().max(120).optional().nullable(),
  is_featured: z.boolean().default(true),
  is_visible: z.boolean().default(true),
  display_order: z.number().int().min(0).default(0),
});

export const uploadInitiateSchema = z.object({
  filename: z.string().trim().min(1).max(240),
  mimeType: z.string().trim().min(3).max(120),
  sizeBytes: z.number().int().positive(),
  prefixCategory: z.enum([
    "original_audio",
    "streaming_audio",
    "artwork",
    "artist_photo",
    "comparison_audio",
    "waveform_data",
  ]),
  trackId: z.string().uuid().optional().nullable(),
  sha256Checksum: z.string().trim().max(128).optional().nullable(),
});

export const uploadCompleteSchema = z.object({
  sessionId: z.string().uuid(),
  parts: z
    .array(
      z.object({
        partNumber: z.number().int().positive(),
        etag: z.string().min(1),
      })
    )
    .optional(),
  durationSeconds: z.number().min(0).optional(),
  sampleRateHz: z.number().int().positive().optional(),
  bitrateKbps: z.number().int().positive().optional(),
  channels: z.number().int().min(1).max(16).optional(),
  waveformPeaks: z.array(z.number().min(-1).max(1)).max(4000).optional(),
  assetKind: z.enum(["original", "streaming", "preview", "waveform"]).optional(),
});

export const playbackHeartbeatSchema = z.object({
  sessionId: z.string().trim().min(8).max(120),
  trackId: z.string().uuid(),
  positionSeconds: z.number().min(0).max(86400),
  deltaSeconds: z.number().min(0).max(60),
  completed: z.boolean().default(false),
  sourceContext: z.string().trim().max(120).optional(),
});

export const artistSettingsUpdateSchema = z.object({
  artist_name: z.string().trim().min(1).max(120),
  wordmark_text: z.string().trim().min(1).max(80),
  tagline: z.string().trim().min(1).max(200),
  logo_url: z.string().trim().optional().nullable(),
  hero_image_url: z.string().trim().optional().nullable(),
  profile_image_url: z.string().trim().optional().nullable(),
  short_bio: z.string().trim().max(1000),
  full_bio: z.string().trim().max(8000),
  musical_background: z.string().trim().max(6000),
  production_philosophy: z.string().trim().max(6000),
  genres_influences: z.string().trim().max(1000),
  experience_summary: z.string().trim().max(4000),
  contact_email: z.string().trim().email().max(180),
  location_label: z.string().trim().max(160),
  availability_label: z.string().trim().max(240),
  seo_title: z.string().trim().min(1).max(160),
  seo_description: z.string().trim().min(1).max(320),
  footer_text: z.string().trim().max(300),
  copyright_notice: z.string().trim().max(240),
  accent_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  secondary_accent_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  storage_quota_bytes: z.number().int().min(104857600),
  storage_warning_threshold_pct: z.number().int().min(10).max(99),
  max_upload_bytes: z.number().int().min(1048576),
  featured_section_visibility: z.record(z.string(), z.boolean()).optional(),
});
