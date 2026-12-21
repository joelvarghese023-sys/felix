-- ============================================================================
-- musicbyfelix — ALL-IN-ONE SUPABASE SETUP (Safe & Idempotent)
-- Paste this entire file into Supabase Dashboard -> SQL Editor -> Run.
-- Sets up: Auth (profiles, user_roles, login_activity, auto-signup triggers),
-- all 28 tables, RLS policies, analytics RPCs, and Felix Manoj seed data.
-- ============================================================================


-- >>> SOURCE: supabase/migrations/0001_initial_schema.sql <<<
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

-- >>> SOURCE: supabase/migrations/0002_rls_and_functions.sql <<<
-- ============================================================================
-- musicbyfelix — Migration 0002: Row-Level Security & Database Functions
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Security definer helper: check whether current user is authorized admin
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role = 'admin'
  );
$$;

-- ----------------------------------------------------------------------------
-- Trigger: automatically create profile & default 'listener' role on signup
-- Public users can NEVER self-assign 'admin'
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data ->> 'display_name', NEW.raw_user_meta_data ->> 'full_name', split_part(COALESCE(NEW.email, 'Listener'), '@', 1)),
    NEW.raw_user_meta_data ->> 'avatar_url'
  )
  ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'listener')
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ----------------------------------------------------------------------------
-- RPC: record_playback_heartbeat
-- Deduplicates qualified plays per (session_id, track_id, event_date)
-- Qualified play = >= 30s active playback OR completed for tracks < 30s
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.record_playback_heartbeat(
  p_session_id TEXT,
  p_track_id UUID,
  p_position_seconds NUMERIC,
  p_delta_seconds NUMERIC,
  p_completed BOOLEAN DEFAULT FALSE,
  p_source_context TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_track_duration NUMERIC := 0;
  v_today DATE := CURRENT_DATE;
  v_prev_qualified BOOLEAN := FALSE;
  v_prev_completed BOOLEAN := FALSE;
  v_new_listened NUMERIC := 0;
  v_now_qualified BOOLEAN := FALSE;
  v_safe_delta NUMERIC := GREATEST(0, LEAST(COALESCE(p_delta_seconds, 0), 60));
  v_existing_id UUID;
BEGIN
  SELECT duration_seconds INTO v_track_duration
  FROM public.tracks
  WHERE id = p_track_id AND status = 'published';

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', FALSE, 'reason', 'track_not_published');
  END IF;

  SELECT id, is_qualified_play, completed, listened_seconds
  INTO v_existing_id, v_prev_qualified, v_prev_completed, v_new_listened
  FROM public.playback_events
  WHERE session_id = p_session_id
    AND track_id = p_track_id
    AND event_date = v_today
  FOR UPDATE;

  IF v_existing_id IS NULL THEN
    v_new_listened := v_safe_delta;
    v_now_qualified := (v_new_listened >= 30) OR (p_completed AND v_track_duration > 0 AND v_track_duration < 30 AND v_new_listened >= 2);

    INSERT INTO public.playback_events (
      session_id, user_id, track_id, source_context,
      position_seconds, listened_seconds, duration_seconds,
      is_qualified_play, completed, event_date
    )
    VALUES (
      p_session_id, v_user_id, p_track_id, p_source_context,
      GREATEST(0, COALESCE(p_position_seconds, 0)), v_new_listened, v_track_duration,
      v_now_qualified, p_completed, v_today
    );

    INSERT INTO public.daily_analytics (stat_date, track_id, qualified_plays, total_listened_seconds, completions, unique_sessions)
    VALUES (
      v_today,
      p_track_id,
      CASE WHEN v_now_qualified THEN 1 ELSE 0 END,
      v_safe_delta,
      CASE WHEN p_completed THEN 1 ELSE 0 END,
      1
    )
    ON CONFLICT (stat_date, track_id) DO UPDATE
      SET qualified_plays = public.daily_analytics.qualified_plays + EXCLUDED.qualified_plays,
          total_listened_seconds = public.daily_analytics.total_listened_seconds + EXCLUDED.total_listened_seconds,
          completions = public.daily_analytics.completions + EXCLUDED.completions,
          unique_sessions = public.daily_analytics.unique_sessions + 1;

    IF v_now_qualified THEN
      UPDATE public.tracks SET play_count = play_count + 1 WHERE id = p_track_id;
    END IF;
  ELSE
    v_new_listened := v_new_listened + v_safe_delta;
    v_now_qualified := v_prev_qualified OR (v_new_listened >= 30) OR (p_completed AND v_track_duration > 0 AND v_track_duration < 30 AND v_new_listened >= 2);

    UPDATE public.playback_events
    SET user_id = COALESCE(user_id, v_user_id),
        position_seconds = GREATEST(0, COALESCE(p_position_seconds, position_seconds)),
        listened_seconds = v_new_listened,
        is_qualified_play = v_now_qualified,
        completed = v_prev_completed OR p_completed
    WHERE id = v_existing_id;

    INSERT INTO public.daily_analytics (stat_date, track_id, qualified_plays, total_listened_seconds, completions, unique_sessions)
    VALUES (
      v_today,
      p_track_id,
      CASE WHEN (NOT v_prev_qualified AND v_now_qualified) THEN 1 ELSE 0 END,
      v_safe_delta,
      CASE WHEN (NOT v_prev_completed AND p_completed) THEN 1 ELSE 0 END,
      0
    )
    ON CONFLICT (stat_date, track_id) DO UPDATE
      SET qualified_plays = public.daily_analytics.qualified_plays + EXCLUDED.qualified_plays,
          total_listened_seconds = public.daily_analytics.total_listened_seconds + EXCLUDED.total_listened_seconds,
          completions = public.daily_analytics.completions + EXCLUDED.completions;

    IF (NOT v_prev_qualified AND v_now_qualified) THEN
      UPDATE public.tracks SET play_count = play_count + 1 WHERE id = p_track_id;
    END IF;
  END IF;

  IF v_user_id IS NOT NULL THEN
    INSERT INTO public.listening_history (user_id, track_id, last_position_seconds, played_seconds, play_count, last_played_at)
    VALUES (v_user_id, p_track_id, GREATEST(0, COALESCE(p_position_seconds, 0)), v_safe_delta, 1, NOW())
    ON CONFLICT (user_id, track_id) DO UPDATE
      SET last_position_seconds = EXCLUDED.last_position_seconds,
          played_seconds = public.listening_history.played_seconds + EXCLUDED.played_seconds,
          play_count = public.listening_history.play_count + CASE WHEN (NOT v_prev_qualified AND v_now_qualified) THEN 1 ELSE 0 END,
          last_played_at = NOW();
  END IF;

  RETURN jsonb_build_object('ok', TRUE, 'qualified', v_now_qualified, 'listened_seconds', v_new_listened);
END;
$$;

-- ----------------------------------------------------------------------------
-- RPC: storage usage summary for Admin cost guardrails
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_storage_usage_summary()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_by_category JSONB;
  v_total_bytes BIGINT;
BEGIN
  IF NOT public.is_admin() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT COALESCE(SUM(size_bytes), 0) INTO v_total_bytes
  FROM public.storage_objects
  WHERE status <> 'deleted';

  SELECT COALESCE(
    jsonb_object_agg(prefix_category::TEXT, cat_bytes),
    '{}'::jsonb
  ) INTO v_by_category
  FROM (
    SELECT prefix_category, COALESCE(SUM(size_bytes), 0) AS cat_bytes
    FROM public.storage_objects
    WHERE status <> 'deleted'
    GROUP BY prefix_category
  ) sub;

  RETURN jsonb_build_object(
    'total_bytes', v_total_bytes,
    'by_category', v_by_category
  );
END;
$$;

-- ----------------------------------------------------------------------------
-- Enable RLS across ALL 27 tables
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.storage_objects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.artist_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tracks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audio_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.genres ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.track_genres ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.album_tracks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.playlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.playlist_tracks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favourites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favourite_albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listening_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.playback_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collaborators ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.track_credits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.production_credits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audio_comparisons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.website_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.upload_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- RLS Policies
-- ----------------------------------------------------------------------------

-- profiles
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_admin());
DROP POLICY IF EXISTS "profiles_update_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_own_or_admin" ON public.profiles
  FOR UPDATE USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

-- user_roles (strictly locked against self-promotion)
DROP POLICY IF EXISTS "user_roles_select_own_or_admin" ON public.user_roles;
CREATE POLICY "user_roles_select_own_or_admin" ON public.user_roles
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
-- Intentionally NO INSERT/UPDATE/DELETE policies for authenticated or anon roles.
-- Only service_role or SQL migrations may promote an admin.

-- storage_objects (original_audio & temp_upload strictly admin-only)
DROP POLICY IF EXISTS "storage_objects_public_select" ON public.storage_objects;
CREATE POLICY "storage_objects_public_select" ON public.storage_objects
  FOR SELECT USING (
    public.is_admin()
    OR (
      is_public = TRUE
      AND status = 'ready'
      AND prefix_category NOT IN ('original_audio', 'temp_upload')
    )
  );
DROP POLICY IF EXISTS "storage_objects_admin_all" ON public.storage_objects;
CREATE POLICY "storage_objects_admin_all" ON public.storage_objects
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- artist_settings
DROP POLICY IF EXISTS "artist_settings_public_select" ON public.artist_settings;
CREATE POLICY "artist_settings_public_select" ON public.artist_settings
  FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "artist_settings_admin_all" ON public.artist_settings;
CREATE POLICY "artist_settings_admin_all" ON public.artist_settings
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- albums
DROP POLICY IF EXISTS "albums_public_select" ON public.albums;
CREATE POLICY "albums_public_select" ON public.albums
  FOR SELECT USING (status = 'published' OR public.is_admin());
DROP POLICY IF EXISTS "albums_admin_all" ON public.albums;
CREATE POLICY "albums_admin_all" ON public.albums
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- tracks
DROP POLICY IF EXISTS "tracks_public_select" ON public.tracks;
CREATE POLICY "tracks_public_select" ON public.tracks
  FOR SELECT USING (
    (status = 'published' AND visibility IN ('public', 'unlisted'))
    OR public.is_admin()
  );
DROP POLICY IF EXISTS "tracks_admin_all" ON public.tracks;
CREATE POLICY "tracks_admin_all" ON public.tracks
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- audio_assets (CRITICAL: 'original' NEVER publicly selectable)
DROP POLICY IF EXISTS "audio_assets_public_select" ON public.audio_assets;
CREATE POLICY "audio_assets_public_select" ON public.audio_assets
  FOR SELECT USING (
    public.is_admin()
    OR (
      asset_kind IN ('streaming', 'preview', 'waveform')
      AND (
        EXISTS (
          SELECT 1 FROM public.tracks t
          WHERE t.id = audio_assets.track_id
            AND t.status = 'published'
            AND t.visibility IN ('public', 'unlisted')
        )
        OR EXISTS (
          SELECT 1 FROM public.audio_comparisons ac
          WHERE (ac.before_asset_id = audio_assets.id OR ac.after_asset_id = audio_assets.id)
            AND ac.status = 'published'
        )
      )
    )
  );
DROP POLICY IF EXISTS "audio_assets_admin_all" ON public.audio_assets;
CREATE POLICY "audio_assets_admin_all" ON public.audio_assets
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- genres & track_genres & album_tracks
DROP POLICY IF EXISTS "genres_public_select" ON public.genres;
CREATE POLICY "genres_public_select" ON public.genres FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "genres_admin_all" ON public.genres;
CREATE POLICY "genres_admin_all" ON public.genres
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "track_genres_public_select" ON public.track_genres;
CREATE POLICY "track_genres_public_select" ON public.track_genres
  FOR SELECT USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.tracks t
      WHERE t.id = track_genres.track_id AND t.status = 'published' AND t.visibility IN ('public', 'unlisted')
    )
  );
DROP POLICY IF EXISTS "track_genres_admin_all" ON public.track_genres;
CREATE POLICY "track_genres_admin_all" ON public.track_genres
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "album_tracks_public_select" ON public.album_tracks;
CREATE POLICY "album_tracks_public_select" ON public.album_tracks
  FOR SELECT USING (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.albums a WHERE a.id = album_tracks.album_id AND a.status = 'published')
  );
DROP POLICY IF EXISTS "album_tracks_admin_all" ON public.album_tracks;
CREATE POLICY "album_tracks_admin_all" ON public.album_tracks
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- playlists & playlist_tracks
DROP POLICY IF EXISTS "playlists_select" ON public.playlists;
CREATE POLICY "playlists_select" ON public.playlists
  FOR SELECT USING (
    public.is_admin()
    OR owner_id = auth.uid()
    OR (is_public = TRUE AND status = 'published')
  );
DROP POLICY IF EXISTS "playlists_listener_insert" ON public.playlists;
CREATE POLICY "playlists_listener_insert" ON public.playlists
  FOR INSERT WITH CHECK (
    public.is_admin()
    OR (
      auth.uid() = owner_id
      AND is_editorial = FALSE
      AND is_featured = FALSE
    )
  );
DROP POLICY IF EXISTS "playlists_owner_update" ON public.playlists;
CREATE POLICY "playlists_owner_update" ON public.playlists
  FOR UPDATE USING (public.is_admin() OR owner_id = auth.uid())
  WITH CHECK (
    public.is_admin()
    OR (
      owner_id = auth.uid()
      AND is_editorial = FALSE
      AND is_featured = FALSE
    )
  );
DROP POLICY IF EXISTS "playlists_owner_delete" ON public.playlists;
CREATE POLICY "playlists_owner_delete" ON public.playlists
  FOR DELETE USING (public.is_admin() OR owner_id = auth.uid());

DROP POLICY IF EXISTS "playlist_tracks_select" ON public.playlist_tracks;
CREATE POLICY "playlist_tracks_select" ON public.playlist_tracks
  FOR SELECT USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.playlists p
      WHERE p.id = playlist_tracks.playlist_id
        AND (p.owner_id = auth.uid() OR (p.is_public = TRUE AND p.status = 'published'))
    )
  );
DROP POLICY IF EXISTS "playlist_tracks_owner_modify" ON public.playlist_tracks;
CREATE POLICY "playlist_tracks_owner_modify" ON public.playlist_tracks
  FOR ALL USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.playlists p
      WHERE p.id = playlist_tracks.playlist_id AND p.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.playlists p
      WHERE p.id = playlist_tracks.playlist_id AND p.owner_id = auth.uid()
    )
  );

-- favourites, favourite_albums, listening_history
DROP POLICY IF EXISTS "favourites_owner_or_admin" ON public.favourites;
CREATE POLICY "favourites_owner_or_admin" ON public.favourites
  FOR ALL USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "favourite_albums_owner_or_admin" ON public.favourite_albums;
CREATE POLICY "favourite_albums_owner_or_admin" ON public.favourite_albums
  FOR ALL USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "listening_history_owner_or_admin" ON public.listening_history;
CREATE POLICY "listening_history_owner_or_admin" ON public.listening_history
  FOR ALL USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

-- playback_events & daily_analytics
DROP POLICY IF EXISTS "playback_events_admin_or_own" ON public.playback_events;
CREATE POLICY "playback_events_admin_or_own" ON public.playback_events
  FOR SELECT USING (public.is_admin() OR auth.uid() = user_id);
DROP POLICY IF EXISTS "playback_events_admin_all" ON public.playback_events;
CREATE POLICY "playback_events_admin_all" ON public.playback_events
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "daily_analytics_admin_select" ON public.daily_analytics;
CREATE POLICY "daily_analytics_admin_select" ON public.daily_analytics
  FOR SELECT USING (public.is_admin());
DROP POLICY IF EXISTS "daily_analytics_admin_all" ON public.daily_analytics;
CREATE POLICY "daily_analytics_admin_all" ON public.daily_analytics
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- collaborators, track_credits, production_credits, audio_comparisons
DROP POLICY IF EXISTS "collaborators_public_select" ON public.collaborators;
CREATE POLICY "collaborators_public_select" ON public.collaborators FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "collaborators_admin_all" ON public.collaborators;
CREATE POLICY "collaborators_admin_all" ON public.collaborators
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "track_credits_public_select" ON public.track_credits;
CREATE POLICY "track_credits_public_select" ON public.track_credits
  FOR SELECT USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.tracks t
      WHERE t.id = track_credits.track_id AND t.status = 'published' AND t.visibility IN ('public', 'unlisted')
    )
  );
DROP POLICY IF EXISTS "track_credits_admin_all" ON public.track_credits;
CREATE POLICY "track_credits_admin_all" ON public.track_credits
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "production_credits_public_select" ON public.production_credits;
CREATE POLICY "production_credits_public_select" ON public.production_credits
  FOR SELECT USING (status = 'published' OR public.is_admin());
DROP POLICY IF EXISTS "production_credits_admin_all" ON public.production_credits;
CREATE POLICY "production_credits_admin_all" ON public.production_credits
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "audio_comparisons_public_select" ON public.audio_comparisons;
CREATE POLICY "audio_comparisons_public_select" ON public.audio_comparisons
  FOR SELECT USING (status = 'published' OR public.is_admin());
DROP POLICY IF EXISTS "audio_comparisons_admin_all" ON public.audio_comparisons;
CREATE POLICY "audio_comparisons_admin_all" ON public.audio_comparisons
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- services & booking_enquiries
DROP POLICY IF EXISTS "services_public_select" ON public.services;
CREATE POLICY "services_public_select" ON public.services
  FOR SELECT USING (is_visible = TRUE OR public.is_admin());
DROP POLICY IF EXISTS "services_admin_all" ON public.services;
CREATE POLICY "services_admin_all" ON public.services
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "booking_enquiries_public_insert" ON public.booking_enquiries;
CREATE POLICY "booking_enquiries_public_insert" ON public.booking_enquiries
  FOR INSERT WITH CHECK (consent_given = TRUE AND status = 'new');
DROP POLICY IF EXISTS "booking_enquiries_admin_select" ON public.booking_enquiries;
CREATE POLICY "booking_enquiries_admin_select" ON public.booking_enquiries
  FOR SELECT USING (public.is_admin());
DROP POLICY IF EXISTS "booking_enquiries_admin_update" ON public.booking_enquiries;
CREATE POLICY "booking_enquiries_admin_update" ON public.booking_enquiries
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "booking_enquiries_admin_delete" ON public.booking_enquiries;
CREATE POLICY "booking_enquiries_admin_delete" ON public.booking_enquiries
  FOR DELETE USING (public.is_admin());

-- website_sections & social_links
DROP POLICY IF EXISTS "website_sections_public_select" ON public.website_sections;
CREATE POLICY "website_sections_public_select" ON public.website_sections
  FOR SELECT USING (is_visible = TRUE OR public.is_admin());
DROP POLICY IF EXISTS "website_sections_admin_all" ON public.website_sections;
CREATE POLICY "website_sections_admin_all" ON public.website_sections
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "social_links_public_select" ON public.social_links;
CREATE POLICY "social_links_public_select" ON public.social_links
  FOR SELECT USING (is_visible = TRUE OR public.is_admin());
DROP POLICY IF EXISTS "social_links_admin_all" ON public.social_links;
CREATE POLICY "social_links_admin_all" ON public.social_links
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- upload_sessions & audit_logs (strictly admin)
DROP POLICY IF EXISTS "upload_sessions_admin_all" ON public.upload_sessions;
CREATE POLICY "upload_sessions_admin_all" ON public.upload_sessions
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "audit_logs_admin_select" ON public.audit_logs;
CREATE POLICY "audit_logs_admin_select" ON public.audit_logs
  FOR SELECT USING (public.is_admin());
DROP POLICY IF EXISTS "audit_logs_admin_insert" ON public.audit_logs;
CREATE POLICY "audit_logs_admin_insert" ON public.audit_logs
  FOR INSERT WITH CHECK (public.is_admin());

-- >>> SOURCE: supabase/migrations/0003_initial_seed.sql <<<
-- ============================================================================
-- musicbyfelix — Migration 0003: Felix Manoj Initial Seed Data
-- Authentic positioning as Music Producer, Music Programmer & Pianist
-- focused on film music and Malayalam cinema.
-- ============================================================================

INSERT INTO public.artist_settings (
  singleton_key,
  artist_name,
  wordmark_text,
  tagline,
  short_bio,
  full_bio,
  musical_background,
  production_philosophy,
  genres_influences,
  experience_summary,
  achievements,
  studio_photos,
  contact_email,
  location_label,
  availability_label,
  seo_title,
  seo_description,
  footer_text,
  copyright_notice
)
VALUES (
  'default',
  'Felix Manoj',
  'musicbyfelix',
  'Music. Crafted with emotion.',
  'Aspiring music producer with a strong musical foundation and 10+ years of keyboard experience. Completed a Master''s in Music Production from Mumbai Music Institute (MMI) in August 2026. Focused on Malayalam film music, Bollywood/Hindi pop, Indian contemporary, and cinematic production.',
  E'Aspiring music producer with a strong musical foundation and 10+ years of keyboard experience. Completed a Master''s in Music Production from Mumbai Music Institute (MMI) in August 2026.\n\nMy primary focus is Malayalam music, with a strong interest in Bollywood/Hindi pop, Indian contemporary and film-style production. I work with Logic Pro, MIDI programming, arrangement, VSTs, sound selection and basic mixing/mastering, and I am eager to develop further in advanced production, sound programming, sound design and professional studio workflows.\n\nStrong familiarity with Christian and contemporary worship music, including keyboard-based accompaniment, chordal arrangements and ensemble-oriented settings.',
  'Keyboard / Piano — 10+ Years. Strong foundation in chords, melodies, accompaniment and song structures, with experience applying keyboard knowledge to arrangement and production.',
  'I believe music is more than sounds and arrangements. Every melody, instrument and musical detail contributes to the emotion of a composition. My approach is centred around thoughtful arrangements, expressive instrumentation and creating sounds that serve the music.',
  'Malayalam Music · Malayalam Film Music · Bollywood / Hindi Pop · Indian Contemporary Music · Christian & Contemporary Worship · Cinematic / Film-style Production · Sound Programming · Sound Design',
  'To gain practical experience through a music production internship and learn directly from experienced producers, composers, musicians and engineers. I am open to different musical styles and eager to contribute while developing advanced production, sound programming, recording, arrangement, mixing and studio skills.',
  '[]'::jsonb,
  '[]'::jsonb,
  'ivoryechobyfelix@gmail.com',
  'Mumbai, Maharashtra',
  'Open to music production internships, collaborations & studio opportunities',
  'musicbyfelix — Felix Manoj | Aspiring Music Producer · Keyboardist · Programmer',
  'Portfolio of Felix Manoj (musicbyfelix) — aspiring music producer, keyboardist, and music programmer based in Mumbai, Maharashtra. MMI Master''s in Music Production (Aug 2026).',
  'Crafting sounds. Expressing emotions. Telling stories through music.',
  '© 2026 musicbyfelix · Felix Manoj. All rights reserved.'
)
ON CONFLICT (singleton_key) DO NOTHING;

INSERT INTO public.genres (name, slug, description)
VALUES
  ('Malayalam Film Music', 'malayalam-film-music', 'Contemporary Malayalam cinema arrangements, covers, and melodic studies.'),
  ('Background Score', 'background-score', 'Cinematic cues and atmospheric storytelling for film and visual media.'),
  ('Piano Instrumental', 'piano-instrumental', 'Piano-driven harmonies, motifs, and expressive solo arrangements.'),
  ('Contemporary Indian', 'contemporary-indian', 'South Indian melodic influences blended with Western harmony and rhythm.'),
  ('Sound Design', 'sound-design', 'Bespoke virtual instrument layering, MIDI programming, and sonic texture.'),
  ('Western Harmony', 'western-harmony', 'Classical and contemporary Western chordal foundations and voicings.')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.services (
  slug,
  title,
  category,
  short_summary,
  description,
  deliverables,
  price_label,
  show_price,
  turnaround_estimate,
  is_featured,
  is_visible,
  display_order
)
VALUES
  (
    'film-music-production',
    'Film Music Production',
    'Film Music',
    'Cinematic arrangements, musical storytelling and background scores.',
    'Collaborative production and arrangement support shaped around story, mood, and emotional clarity — blending Indian melodic sensibility with Western harmonic depth.',
    ARRAY['Cinematic arrangement drafts', 'Layered instrumentation & orchestration', 'Logic Pro 12 project & stem delivery', 'Iterative director/composer revisions'],
    'Custom Project Quote',
    FALSE,
    'Project dependent',
    TRUE,
    TRUE,
    1
  ),
  (
    'music-programming',
    'Music Programming',
    'Programming',
    'MIDI programming, virtual instruments, rhythms and arrangements.',
    'Detailed MIDI mockups, expressive virtual instrument performances, Indian and contemporary rhythm programming, and structured arrangement preparation in Logic Pro 12.',
    ARRAY['Expressive MIDI & virtual instrument tracks', 'Rhythm & percussion programming', 'Tempo-mapped Logic Pro stems', 'Ready-to-record arrangement beds'],
    'Custom Project Quote',
    FALSE,
    '3–7 business days',
    TRUE,
    TRUE,
    2
  ),
  (
    'piano-and-keys',
    'Piano',
    'Keys & Harmony',
    'Piano performance, harmonies, melodies and musical expression.',
    'Rooted in approximately 10 years of piano playing and Western musical foundations — expressive keyboard parts, chord voicings, and piano-led sketching for songs and scores.',
    ARRAY['Clean MIDI & stereo audio piano takes', 'Harmonic re-harmonization & voicings', 'Melodic sketches & motif exploration'],
    'Custom Project Quote',
    FALSE,
    '2–5 business days',
    TRUE,
    TRUE,
    3
  ),
  (
    'audio-production',
    'Audio Production',
    'Production Workflow',
    'Recording, editing, mixing and production workflows.',
    'Clean DAW session organization, vocal and instrument recording preparation, editing, balancing, and collaborative production workflows built in Logic Pro 12 with Waves and stock plugins.',
    ARRAY['Organized Logic Pro session & edits', 'Clean vocal/instrument comping', 'Balanced rough & final mix passes', 'Organized stereo & stem exports'],
    'Custom Project Quote',
    FALSE,
    '5–10 business days',
    TRUE,
    TRUE,
    4
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.website_sections (
  page_key,
  section_key,
  title,
  subtitle,
  body_markdown,
  cta_label,
  cta_href,
  display_order
)
VALUES
  (
    'home',
    'hero',
    'Music. Crafted with emotion.',
    'ASPIRING MUSIC PRODUCER · KEYBOARDIST · MUSIC PROGRAMMER',
    'Aspiring music producer with a strong musical foundation and 10+ years of keyboard experience. Completed a Master''s in Music Production from Mumbai Music Institute (MMI) in August 2026. Focused on Malayalam film music, Bollywood/Hindi pop, Indian contemporary, and cinematic production.',
    'Listen to Music',
    '/music',
    1
  ),
  (
    'home',
    'editorial_statement',
    'Emotion Over Everything.',
    'ARTISTIC DIRECTION',
    'I believe music is more than sounds and arrangements. Every melody, instrument and musical detail contributes to the emotion of a composition. My approach blends Malayalam film music sensibility, piano-driven harmonies, Indian rhythms, and Western instrumentation.',
    'About Felix',
    '/about',
    2
  ),
  (
    'home',
    'booking_cta',
    'Let''s craft something meaningful.',
    'COLLABORATIONS & OPPORTUNITIES',
    'Open to collaborating with music directors, composers, production houses, and independent artists across film music, programming, piano performance, and arrangements.',
    'Get in Touch',
    '/contact',
    3
  )
ON CONFLICT (page_key, section_key) DO NOTHING;

INSERT INTO public.social_links (platform, label, url, icon_name, is_visible, display_order)
VALUES
  ('Google Drive Portfolio', 'Google Drive Portfolio', 'https://drive.google.com/file/d/1mFrV_uvjl08Q3stWQ6IYsv6-PCZdWf7T/view?usp=drive_link', 'folder', TRUE, 1),
  ('Instagram', 'Instagram', 'https://instagram.com', 'instagram', TRUE, 2),
  ('YouTube', 'YouTube', 'https://youtube.com', 'youtube', TRUE, 3),
  ('Spotify', 'Spotify', 'https://open.spotify.com', 'disc', TRUE, 4)
ON CONFLICT DO NOTHING;

-- >>> SOURCE: supabase/migrations/0004_felix_profile_update.sql <<<
-- ============================================================================
-- musicbyfelix — Migration 0004: Update Default Profile to Felix Manoj
-- Safe idempotent update for existing installations seeded prior to profile input.
-- ============================================================================

UPDATE public.artist_settings
SET
  artist_name = 'Felix Manoj',
  wordmark_text = 'musicbyfelix',
  tagline = 'Music. Crafted with emotion.',
  short_bio = 'Aspiring music producer with a strong musical foundation and 10+ years of keyboard experience. Completed a Master''s in Music Production from Mumbai Music Institute (MMI) in August 2026. Focused on Malayalam film music, Bollywood/Hindi pop, Indian contemporary, and cinematic production.',
  full_bio = E'Aspiring music producer with a strong musical foundation and 10+ years of keyboard experience. Completed a Master''s in Music Production from Mumbai Music Institute (MMI) in August 2026.\n\nMy primary focus is Malayalam music, with a strong interest in Bollywood/Hindi pop, Indian contemporary and film-style production. I work with Logic Pro, MIDI programming, arrangement, VSTs, sound selection and basic mixing/mastering, and I am eager to develop further in advanced production, sound programming, sound design and professional studio workflows.\n\nStrong familiarity with Christian and contemporary worship music, including keyboard-based accompaniment, chordal arrangements and ensemble-oriented settings.',
  musical_background = 'Keyboard / Piano — 10+ Years. Strong foundation in chords, melodies, accompaniment and song structures, with experience applying keyboard knowledge to arrangement and production.',
  production_philosophy = 'I believe music is more than sounds and arrangements. Every melody, instrument and musical detail contributes to the emotion of a composition. My approach is centred around thoughtful arrangements, expressive instrumentation and creating sounds that serve the music.',
  genres_influences = 'Malayalam Music · Malayalam Film Music · Bollywood / Hindi Pop · Indian Contemporary Music · Christian & Contemporary Worship · Cinematic / Film-style Production · Sound Programming · Sound Design',
  experience_summary = 'To gain practical experience through a music production internship and learn directly from experienced producers, composers, musicians and engineers. I am open to different musical styles and eager to contribute while developing advanced production, sound programming, recording, arrangement, mixing and studio skills.',
  contact_email = 'ivoryechobyfelix@gmail.com',
  location_label = 'Mumbai, Maharashtra',
  availability_label = 'Open to music production internships, collaborations & studio opportunities',
  seo_title = 'musicbyfelix — Felix Manoj | Aspiring Music Producer · Keyboardist · Programmer',
  seo_description = 'Portfolio of Felix Manoj (musicbyfelix) — aspiring music producer, keyboardist, and music programmer based in Mumbai, Maharashtra. MMI Master''s in Music Production (Aug 2026).',
  footer_text = 'Crafting sounds. Expressing emotions. Telling stories through music.',
  copyright_notice = '© 2026 musicbyfelix · Felix Manoj. All rights reserved.'
WHERE singleton_key = 'default';

UPDATE public.website_sections
SET
  title = 'Music. Crafted with emotion.',
  subtitle = 'ASPIRING MUSIC PRODUCER · KEYBOARDIST · MUSIC PROGRAMMER',
  body_markdown = 'Aspiring music producer with a strong musical foundation and 10+ years of keyboard experience. Completed a Master''s in Music Production from Mumbai Music Institute (MMI) in August 2026. Focused on Malayalam film music, Bollywood/Hindi pop, Indian contemporary, and cinematic production.',
  cta_label = 'Listen to Music',
  cta_href = '/music'
WHERE page_key = 'home' AND section_key = 'hero';

UPDATE public.website_sections
SET
  title = 'Emotion Over Everything.',
  subtitle = 'ARTISTIC DIRECTION',
  body_markdown = 'I believe music is more than sounds and arrangements. Every melody, instrument and musical detail contributes to the emotion of a composition. My approach blends Malayalam film music sensibility, piano-driven harmonies, Indian rhythms, and Western instrumentation.'
WHERE page_key = 'home' AND section_key = 'editorial_statement';

INSERT INTO public.social_links (platform, label, url, icon_name, is_visible, display_order)
SELECT
  'Google Drive Portfolio',
  'Google Drive Portfolio',
  'https://drive.google.com/file/d/1mFrV_uvjl08Q3stWQ6IYsv6-PCZdWf7T/view?usp=drive_link',
  'folder',
  TRUE,
  0
WHERE NOT EXISTS (
  SELECT 1 FROM public.social_links WHERE platform = 'Google Drive Portfolio'
);

-- >>> SOURCE: supabase/migrations/0005_auth_hardening.sql <<<
-- ============================================================================
-- musicbyfelix — Migration 0005: Auth Database Hardening & Profile Sync
-- Guarantees airtight login/signup integrity, email sync, tamper protection,
-- login activity tracking, and safe backfill for existing auth.users rows.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Optional lightweight login_activity table (strictly own-or-admin RLS)
--    Tracks sign-in timestamps and provider without invasive fingerprinting.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.login_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  provider TEXT NOT NULL DEFAULT 'email',
  signed_in_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_login_activity_user_time
  ON public.login_activity(user_id, signed_in_at DESC);

ALTER TABLE public.login_activity ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "login_activity_select_own_or_admin" ON public.login_activity;
CREATE POLICY "login_activity_select_own_or_admin" ON public.login_activity
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "login_activity_insert_own" ON public.login_activity;
CREATE POLICY "login_activity_insert_own" ON public.login_activity
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 2. Keep profiles.email synced whenever auth.users.email changes
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_user_email_updated()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.email IS DISTINCT FROM OLD.email THEN
    UPDATE public.profiles
    SET email = COALESCE(NEW.email, email),
        updated_at = NOW()
    WHERE id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_email_updated ON auth.users;
CREATE TRIGGER on_auth_user_email_updated
  AFTER UPDATE OF email ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_user_email_updated();

-- ----------------------------------------------------------------------------
-- 3. Prevent non-admin users from altering immutable profile identity columns
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.prevent_profile_identity_tampering()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.role() <> 'service_role' AND NOT public.is_admin() THEN
    IF NEW.id IS DISTINCT FROM OLD.id THEN
      RAISE EXCEPTION 'Cannot change profile ID' USING ERRCODE = 'insufficient_privilege';
    END IF;
    IF NEW.email IS DISTINCT FROM OLD.email THEN
      RAISE EXCEPTION 'Email changes must go through authentication verification' USING ERRCODE = 'insufficient_privilege';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_protect_identity ON public.profiles;
CREATE TRIGGER trg_profiles_protect_identity
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_profile_identity_tampering();

-- ----------------------------------------------------------------------------
-- 4. RPC: record safe login event for the currently signed-in user
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.record_login_event(p_provider TEXT DEFAULT 'email')
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_provider TEXT := LEFT(COALESCE(NULLIF(TRIM(p_provider), ''), 'email'), 32);
BEGIN
  IF v_uid IS NULL THEN
    RETURN;
  END IF;

  INSERT INTO public.login_activity (user_id, provider)
  VALUES (v_uid, v_provider);
END;
$$;

-- ----------------------------------------------------------------------------
-- 5. Idempotent backfill for any auth.users created before triggers existed
-- ----------------------------------------------------------------------------
INSERT INTO public.profiles (id, email, display_name, avatar_url)
SELECT
  u.id,
  COALESCE(u.email, ''),
  COALESCE(
    u.raw_user_meta_data ->> 'display_name',
    u.raw_user_meta_data ->> 'full_name',
    split_part(COALESCE(u.email, 'Listener'), '@', 1)
  ),
  u.raw_user_meta_data ->> 'avatar_url'
FROM auth.users u
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.user_roles (user_id, role)
SELECT p.id, 'listener'
FROM public.profiles p
ON CONFLICT (user_id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 6. Producer Admin Promotion (RUN MANUALLY ONLY AFTER SIGNING UP ONCE)
-- ----------------------------------------------------------------------------
-- After registering your producer account via /register and confirming email,
-- uncomment and run the block below with your exact email in Supabase SQL Editor:
--
-- UPDATE public.user_roles
-- SET role = 'admin'
-- WHERE user_id = (
--   SELECT id FROM auth.users WHERE email = 'ivoryechobyfelix@gmail.com' LIMIT 1
-- );
