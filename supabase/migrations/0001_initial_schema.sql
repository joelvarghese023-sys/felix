-- ============================================================================
-- musicbyfelix — Migration 0001: Normalized PostgreSQL Schema
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ----------------------------------------------------------------------------
-- Enums
-- ----------------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('listener', 'admin');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.track_visibility AS ENUM ('public', 'unlisted', 'private');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.track_status AS ENUM ('draft', 'processing', 'ready', 'published', 'failed', 'archived');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.audio_asset_kind AS ENUM ('original', 'streaming', 'preview', 'waveform');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.release_type AS ENUM ('single', 'ep', 'album', 'compilation');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.publish_status AS ENUM ('draft', 'published', 'archived');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.enquiry_status AS ENUM (
    'new',
    'contacted',
    'in_discussion',
    'confirmed',
    'completed',
    'rejected',
    'archived'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.storage_prefix_category AS ENUM (
    'original_audio',
    'streaming_audio',
    'artwork',
    'artist_photo',
    'comparison_audio',
    'waveform_data',
    'temp_upload'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.storage_object_status AS ENUM ('pending', 'ready', 'orphaned', 'deleted');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.upload_mode AS ENUM ('single', 'multipart');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.upload_session_status AS ENUM (
    'initiated',
    'uploading',
    'completed',
    'aborted',
    'failed',
    'expired'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ----------------------------------------------------------------------------
-- Utility trigger function for updated_at
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 1. profiles & 2. user_roles
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  display_name TEXT,
  avatar_url TEXT,
  preferences JSONB NOT NULL DEFAULT '{"theme": "dark", "visualizerMode": "bars", "reducedMotion": false}'::jsonb,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  role public.app_role NOT NULL DEFAULT 'listener',
  assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 3. storage_objects (referenced by media entities)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.storage_objects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL DEFAULT 'b2',
  bucket TEXT NOT NULL,
  object_key TEXT NOT NULL UNIQUE,
  prefix_category public.storage_prefix_category NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes BIGINT NOT NULL CHECK (size_bytes >= 0),
  sha256_checksum TEXT,
  is_public BOOLEAN NOT NULL DEFAULT FALSE,
  status public.storage_object_status NOT NULL DEFAULT 'pending',
  uploaded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_storage_objects_category_status
  ON public.storage_objects(prefix_category, status);

-- ----------------------------------------------------------------------------
-- 4. artist_settings (singleton editorial & site configuration)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.artist_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  singleton_key TEXT NOT NULL UNIQUE DEFAULT 'default',
  artist_name TEXT NOT NULL DEFAULT 'Felix',
  wordmark_text TEXT NOT NULL DEFAULT 'musicbyfelix',
  tagline TEXT NOT NULL DEFAULT 'Sound. Crafted with intention.',
  logo_url TEXT,
  hero_image_url TEXT,
  hero_image_object_id UUID REFERENCES public.storage_objects(id) ON DELETE SET NULL,
  profile_image_url TEXT,
  profile_image_object_id UUID REFERENCES public.storage_objects(id) ON DELETE SET NULL,
  short_bio TEXT NOT NULL DEFAULT '',
  full_bio TEXT NOT NULL DEFAULT '',
  musical_background TEXT NOT NULL DEFAULT '',
  production_philosophy TEXT NOT NULL DEFAULT '',
  genres_influences TEXT NOT NULL DEFAULT '',
  experience_summary TEXT NOT NULL DEFAULT '',
  achievements JSONB NOT NULL DEFAULT '[]'::jsonb,
  studio_photos JSONB NOT NULL DEFAULT '[]'::jsonb,
  contact_email TEXT NOT NULL DEFAULT 'booking@musicbyfelix.example',
  location_label TEXT NOT NULL DEFAULT 'Worldwide / Remote Studio',
  availability_label TEXT NOT NULL DEFAULT 'Accepting select production & mixing commissions',
  seo_title TEXT NOT NULL DEFAULT 'musicbyfelix — Sound. Crafted with intention.',
  seo_description TEXT NOT NULL DEFAULT 'Official music producer portfolio and streaming platform for musicbyfelix.',
  og_image_url TEXT,
  footer_text TEXT NOT NULL DEFAULT 'Sound. Crafted with intention.',
  copyright_notice TEXT NOT NULL DEFAULT '© musicbyfelix. All rights reserved.',
  accent_color TEXT NOT NULL DEFAULT '#D4AF37',
  secondary_accent_color TEXT NOT NULL DEFAULT '#E8D6AE',
  storage_quota_bytes BIGINT NOT NULL DEFAULT 10737418240 CHECK (storage_quota_bytes > 0),
  storage_warning_threshold_pct INT NOT NULL DEFAULT 80 CHECK (storage_warning_threshold_pct BETWEEN 10 AND 99),
  max_upload_bytes BIGINT NOT NULL DEFAULT 262144000 CHECK (max_upload_bytes > 0),
  featured_section_visibility JSONB NOT NULL DEFAULT '{"hero":true,"featuredTracks":true,"latestReleases":true,"featuredAlbums":true,"credits":true,"comparisons":true,"services":true,"cta":true}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 5. albums & 6. tracks & 7. audio_assets
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.albums (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  release_type public.release_type NOT NULL DEFAULT 'album',
  artist_name TEXT NOT NULL DEFAULT 'musicbyfelix',
  cover_image_url TEXT,
  cover_storage_object_id UUID REFERENCES public.storage_objects(id) ON DELETE SET NULL,
  description TEXT,
  release_date DATE,
  genre TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  status public.publish_status NOT NULL DEFAULT 'draft',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_albums_status_release
  ON public.albums(status, release_date DESC);
CREATE INDEX IF NOT EXISTS idx_albums_title_trgm
  ON public.albums USING gin (title gin_trgm_ops);

CREATE TABLE IF NOT EXISTS public.tracks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  artist_name TEXT NOT NULL DEFAULT 'musicbyfelix',
  featured_artists TEXT[] NOT NULL DEFAULT '{}',
  composer TEXT,
  producer TEXT DEFAULT 'musicbyfelix',
  mixing_engineer TEXT,
  mastering_engineer TEXT,
  primary_genre TEXT,
  subgenre TEXT,
  mood TEXT,
  bpm INT CHECK (bpm IS NULL OR (bpm > 0 AND bpm < 400)),
  musical_key TEXT,
  release_date DATE,
  description TEXT,
  copyright_info TEXT,
  isrc TEXT,
  album_id UUID REFERENCES public.albums(id) ON DELETE SET NULL,
  track_order INT NOT NULL DEFAULT 1,
  duration_seconds NUMERIC(10, 3) NOT NULL DEFAULT 0 CHECK (duration_seconds >= 0),
  artwork_url TEXT,
  artwork_storage_object_id UUID REFERENCES public.storage_objects(id) ON DELETE SET NULL,
  external_links JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  visibility public.track_visibility NOT NULL DEFAULT 'public',
  status public.track_status NOT NULL DEFAULT 'draft',
  play_count INT NOT NULL DEFAULT 0 CHECK (play_count >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tracks_status_vis_release
  ON public.tracks(status, visibility, release_date DESC);
CREATE INDEX IF NOT EXISTS idx_tracks_genre_mood
  ON public.tracks(primary_genre, mood);
CREATE INDEX IF NOT EXISTS idx_tracks_play_count
  ON public.tracks(play_count DESC);
CREATE INDEX IF NOT EXISTS idx_tracks_title_trgm
  ON public.tracks USING gin (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_tracks_artist_trgm
  ON public.tracks USING gin (artist_name gin_trgm_ops);

CREATE TABLE IF NOT EXISTS public.audio_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  track_id UUID REFERENCES public.tracks(id) ON DELETE CASCADE,
  asset_kind public.audio_asset_kind NOT NULL,
  storage_object_id UUID REFERENCES public.storage_objects(id) ON DELETE CASCADE,
  mime_type TEXT NOT NULL,
  codec TEXT,
  bitrate_kbps INT,
  sample_rate_hz INT,
  channels INT,
  file_size_bytes BIGINT NOT NULL DEFAULT 0 CHECK (file_size_bytes >= 0),
  duration_seconds NUMERIC(10, 3) NOT NULL DEFAULT 0 CHECK (duration_seconds >= 0),
  lufs_integrated NUMERIC(6, 2),
  true_peak_db NUMERIC(6, 2),
  waveform_peaks JSONB,
  is_primary BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audio_assets_track_kind
  ON public.audio_assets(track_id, asset_kind);

-- ----------------------------------------------------------------------------
-- 8. genres & 9. track_genres & 10. album_tracks
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.genres (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.track_genres (
  track_id UUID NOT NULL REFERENCES public.tracks(id) ON DELETE CASCADE,
  genre_id UUID NOT NULL REFERENCES public.genres(id) ON DELETE CASCADE,
  PRIMARY KEY (track_id, genre_id)
);

CREATE TABLE IF NOT EXISTS public.album_tracks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  album_id UUID NOT NULL REFERENCES public.albums(id) ON DELETE CASCADE,
  track_id UUID NOT NULL REFERENCES public.tracks(id) ON DELETE CASCADE,
  disc_number INT NOT NULL DEFAULT 1 CHECK (disc_number > 0),
  track_number INT NOT NULL CHECK (track_number > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (album_id, track_id)
);

CREATE INDEX IF NOT EXISTS idx_album_tracks_order
  ON public.album_tracks(album_id, disc_number, track_number);

-- ----------------------------------------------------------------------------
-- 11. playlists & 12. playlist_tracks
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.playlists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT,
  cover_image_url TEXT,
  cover_storage_object_id UUID REFERENCES public.storage_objects(id) ON DELETE SET NULL,
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  is_editorial BOOLEAN NOT NULL DEFAULT FALSE,
  is_public BOOLEAN NOT NULL DEFAULT FALSE,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  status public.publish_status NOT NULL DEFAULT 'published',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_playlists_public
  ON public.playlists(is_public, is_editorial, is_featured, status);

CREATE TABLE IF NOT EXISTS public.playlist_tracks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  playlist_id UUID NOT NULL REFERENCES public.playlists(id) ON DELETE CASCADE,
  track_id UUID NOT NULL REFERENCES public.tracks(id) ON DELETE CASCADE,
  position INT NOT NULL CHECK (position >= 0),
  added_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (playlist_id, track_id)
);

CREATE INDEX IF NOT EXISTS idx_playlist_tracks_position
  ON public.playlist_tracks(playlist_id, position);

-- ----------------------------------------------------------------------------
-- 13. favourites, 14. favourite_albums, 15. listening_history
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.favourites (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  track_id UUID NOT NULL REFERENCES public.tracks(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, track_id)
);

CREATE TABLE IF NOT EXISTS public.favourite_albums (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  album_id UUID NOT NULL REFERENCES public.albums(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, album_id)
);

CREATE TABLE IF NOT EXISTS public.listening_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  track_id UUID NOT NULL REFERENCES public.tracks(id) ON DELETE CASCADE,
  last_position_seconds NUMERIC(10, 3) NOT NULL DEFAULT 0,
  played_seconds NUMERIC(12, 3) NOT NULL DEFAULT 0,
  play_count INT NOT NULL DEFAULT 1,
  last_played_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, track_id)
);

CREATE INDEX IF NOT EXISTS idx_listening_history_user_recent
  ON public.listening_history(user_id, last_played_at DESC);

-- ----------------------------------------------------------------------------
-- 16. playback_events & 17. daily_analytics
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.playback_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  track_id UUID NOT NULL REFERENCES public.tracks(id) ON DELETE CASCADE,
  source_context TEXT,
  position_seconds NUMERIC(10, 3) NOT NULL DEFAULT 0,
  listened_seconds NUMERIC(10, 3) NOT NULL DEFAULT 0,
  duration_seconds NUMERIC(10, 3) NOT NULL DEFAULT 0,
  is_qualified_play BOOLEAN NOT NULL DEFAULT FALSE,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  event_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (session_id, track_id, event_date)
);

CREATE INDEX IF NOT EXISTS idx_playback_events_date_track
  ON public.playback_events(event_date, track_id);

CREATE TABLE IF NOT EXISTS public.daily_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stat_date DATE NOT NULL,
  track_id UUID NOT NULL REFERENCES public.tracks(id) ON DELETE CASCADE,
  qualified_plays INT NOT NULL DEFAULT 0,
  total_listened_seconds NUMERIC(14, 3) NOT NULL DEFAULT 0,
  completions INT NOT NULL DEFAULT 0,
  unique_sessions INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (stat_date, track_id)
);

CREATE INDEX IF NOT EXISTS idx_daily_analytics_date
  ON public.daily_analytics(stat_date DESC);

-- ----------------------------------------------------------------------------
-- 18. collaborators, 19. track_credits, 20. production_credits
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.collaborators (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  bio TEXT,
  website_url TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.track_credits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  track_id UUID NOT NULL REFERENCES public.tracks(id) ON DELETE CASCADE,
  collaborator_id UUID NOT NULL REFERENCES public.collaborators(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  credit_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (track_id, collaborator_id, role)
);

CREATE TABLE IF NOT EXISTS public.production_credits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  project_title TEXT NOT NULL,
  artist_name TEXT NOT NULL,
  release_year INT CHECK (release_year IS NULL OR (release_year >= 1950 AND release_year <= 2100)),
  credit_roles TEXT[] NOT NULL DEFAULT '{}',
  description TEXT,
  artwork_url TEXT,
  artwork_storage_object_id UUID REFERENCES public.storage_objects(id) ON DELETE SET NULL,
  related_track_id UUID REFERENCES public.tracks(id) ON DELETE SET NULL,
  external_url TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  display_order INT NOT NULL DEFAULT 0,
  status public.publish_status NOT NULL DEFAULT 'draft',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_production_credits_status
  ON public.production_credits(status, display_order, release_year DESC);
CREATE INDEX IF NOT EXISTS idx_production_credits_title_trgm
  ON public.production_credits USING gin (project_title gin_trgm_ops);

-- ----------------------------------------------------------------------------
-- 21. audio_comparisons (Before & After Mixing/Mastering)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audio_comparisons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  artist_or_project TEXT NOT NULL,
  description TEXT,
  service_category TEXT NOT NULL DEFAULT 'Mixing & Mastering',
  before_label TEXT NOT NULL DEFAULT 'Before (Unprocessed Mix)',
  after_label TEXT NOT NULL DEFAULT 'After (Mixed & Mastered)',
  before_asset_id UUID REFERENCES public.audio_assets(id) ON DELETE SET NULL,
  after_asset_id UUID REFERENCES public.audio_assets(id) ON DELETE SET NULL,
  before_lufs NUMERIC(6, 2),
  after_lufs NUMERIC(6, 2),
  loudness_match_gain_db NUMERIC(6, 2) NOT NULL DEFAULT 0,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  status public.publish_status NOT NULL DEFAULT 'draft',
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 22. services & 23. booking_enquiries
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  short_summary TEXT NOT NULL,
  description TEXT NOT NULL,
  deliverables TEXT[] NOT NULL DEFAULT '{}',
  price_label TEXT,
  show_price BOOLEAN NOT NULL DEFAULT FALSE,
  turnaround_estimate TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT TRUE,
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.booking_enquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  service_required TEXT NOT NULL,
  project_description TEXT NOT NULL,
  estimated_budget TEXT,
  preferred_completion_date DATE,
  reference_link TEXT,
  consent_given BOOLEAN NOT NULL CHECK (consent_given = TRUE),
  status public.enquiry_status NOT NULL DEFAULT 'new',
  internal_notes TEXT,
  source_ip_hash TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_booking_enquiries_status_created
  ON public.booking_enquiries(status, created_at DESC);

-- ----------------------------------------------------------------------------
-- 24. website_sections & 25. social_links
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.website_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  page_key TEXT NOT NULL,
  section_key TEXT NOT NULL,
  title TEXT,
  subtitle TEXT,
  body_markdown TEXT,
  cta_label TEXT,
  cta_href TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (page_key, section_key)
);

CREATE TABLE IF NOT EXISTS public.social_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  platform TEXT NOT NULL,
  label TEXT NOT NULL,
  url TEXT NOT NULL,
  icon_name TEXT NOT NULL DEFAULT 'globe',
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 26. upload_sessions & 27. audit_logs
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.upload_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  track_id UUID REFERENCES public.tracks(id) ON DELETE SET NULL,
  storage_object_id UUID REFERENCES public.storage_objects(id) ON DELETE SET NULL,
  upload_mode public.upload_mode NOT NULL DEFAULT 'single',
  multipart_upload_id TEXT,
  original_filename TEXT NOT NULL,
  safe_filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  expected_size_bytes BIGINT NOT NULL CHECK (expected_size_bytes > 0),
  uploaded_bytes BIGINT NOT NULL DEFAULT 0 CHECK (uploaded_bytes >= 0),
  status public.upload_session_status NOT NULL DEFAULT 'initiated',
  error_message TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_upload_sessions_status_expires
  ON public.upload_sessions(status, expires_at);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created
  ON public.audit_logs(created_at DESC);

-- ----------------------------------------------------------------------------
-- Attach updated_at triggers
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'profiles',
    'user_roles',
    'storage_objects',
    'artist_settings',
    'albums',
    'tracks',
    'audio_assets',
    'playlists',
    'playback_events',
    'daily_analytics',
    'collaborators',
    'production_credits',
    'audio_comparisons',
    'services',
    'booking_enquiries',
    'website_sections',
    'social_links',
    'upload_sessions'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      tbl,
      tbl
    );
  END LOOP;
END $$;

-- ----------------------------------------------------------------------------
-- Enforce: A track cannot be published without a ready streaming audio asset
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.enforce_track_streaming_before_publish()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.status = 'published' THEN
    IF NOT EXISTS (
      SELECT 1
      FROM public.audio_assets aa
      WHERE aa.track_id = NEW.id
        AND aa.asset_kind = 'streaming'
    ) THEN
      RAISE EXCEPTION 'Track cannot be published until an optimized streaming audio asset is attached.'
        USING ERRCODE = 'check_violation';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_tracks_require_streaming_publish ON public.tracks;
CREATE TRIGGER trg_tracks_require_streaming_publish
  BEFORE INSERT OR UPDATE OF status ON public.tracks
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_track_streaming_before_publish();
