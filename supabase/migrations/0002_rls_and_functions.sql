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
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_admin());
CREATE POLICY "profiles_update_own_or_admin" ON public.profiles
  FOR UPDATE USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

-- user_roles (strictly locked against self-promotion)
CREATE POLICY "user_roles_select_own_or_admin" ON public.user_roles
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
-- Intentionally NO INSERT/UPDATE/DELETE policies for authenticated or anon roles.
-- Only service_role or SQL migrations may promote an admin.

-- storage_objects (original_audio & temp_upload strictly admin-only)
CREATE POLICY "storage_objects_public_select" ON public.storage_objects
  FOR SELECT USING (
    public.is_admin()
    OR (
      is_public = TRUE
      AND status = 'ready'
      AND prefix_category NOT IN ('original_audio', 'temp_upload')
    )
  );
CREATE POLICY "storage_objects_admin_all" ON public.storage_objects
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- artist_settings
CREATE POLICY "artist_settings_public_select" ON public.artist_settings
  FOR SELECT USING (TRUE);
CREATE POLICY "artist_settings_admin_all" ON public.artist_settings
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- albums
CREATE POLICY "albums_public_select" ON public.albums
  FOR SELECT USING (status = 'published' OR public.is_admin());
CREATE POLICY "albums_admin_all" ON public.albums
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- tracks
CREATE POLICY "tracks_public_select" ON public.tracks
  FOR SELECT USING (
    (status = 'published' AND visibility IN ('public', 'unlisted'))
    OR public.is_admin()
  );
CREATE POLICY "tracks_admin_all" ON public.tracks
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- audio_assets (CRITICAL: 'original' NEVER publicly selectable)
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
CREATE POLICY "audio_assets_admin_all" ON public.audio_assets
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- genres & track_genres & album_tracks
CREATE POLICY "genres_public_select" ON public.genres FOR SELECT USING (TRUE);
CREATE POLICY "genres_admin_all" ON public.genres
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "track_genres_public_select" ON public.track_genres
  FOR SELECT USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.tracks t
      WHERE t.id = track_genres.track_id AND t.status = 'published' AND t.visibility IN ('public', 'unlisted')
    )
  );
CREATE POLICY "track_genres_admin_all" ON public.track_genres
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "album_tracks_public_select" ON public.album_tracks
  FOR SELECT USING (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.albums a WHERE a.id = album_tracks.album_id AND a.status = 'published')
  );
CREATE POLICY "album_tracks_admin_all" ON public.album_tracks
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- playlists & playlist_tracks
CREATE POLICY "playlists_select" ON public.playlists
  FOR SELECT USING (
    public.is_admin()
    OR owner_id = auth.uid()
    OR (is_public = TRUE AND status = 'published')
  );
CREATE POLICY "playlists_listener_insert" ON public.playlists
  FOR INSERT WITH CHECK (
    public.is_admin()
    OR (
      auth.uid() = owner_id
      AND is_editorial = FALSE
      AND is_featured = FALSE
    )
  );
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
CREATE POLICY "playlists_owner_delete" ON public.playlists
  FOR DELETE USING (public.is_admin() OR owner_id = auth.uid());

CREATE POLICY "playlist_tracks_select" ON public.playlist_tracks
  FOR SELECT USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.playlists p
      WHERE p.id = playlist_tracks.playlist_id
        AND (p.owner_id = auth.uid() OR (p.is_public = TRUE AND p.status = 'published'))
    )
  );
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
CREATE POLICY "favourites_owner_or_admin" ON public.favourites
  FOR ALL USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "favourite_albums_owner_or_admin" ON public.favourite_albums
  FOR ALL USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "listening_history_owner_or_admin" ON public.listening_history
  FOR ALL USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

-- playback_events & daily_analytics
CREATE POLICY "playback_events_admin_or_own" ON public.playback_events
  FOR SELECT USING (public.is_admin() OR auth.uid() = user_id);
CREATE POLICY "playback_events_admin_all" ON public.playback_events
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "daily_analytics_admin_select" ON public.daily_analytics
  FOR SELECT USING (public.is_admin());
CREATE POLICY "daily_analytics_admin_all" ON public.daily_analytics
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- collaborators, track_credits, production_credits, audio_comparisons
CREATE POLICY "collaborators_public_select" ON public.collaborators FOR SELECT USING (TRUE);
CREATE POLICY "collaborators_admin_all" ON public.collaborators
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "track_credits_public_select" ON public.track_credits
  FOR SELECT USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.tracks t
      WHERE t.id = track_credits.track_id AND t.status = 'published' AND t.visibility IN ('public', 'unlisted')
    )
  );
CREATE POLICY "track_credits_admin_all" ON public.track_credits
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "production_credits_public_select" ON public.production_credits
  FOR SELECT USING (status = 'published' OR public.is_admin());
CREATE POLICY "production_credits_admin_all" ON public.production_credits
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "audio_comparisons_public_select" ON public.audio_comparisons
  FOR SELECT USING (status = 'published' OR public.is_admin());
CREATE POLICY "audio_comparisons_admin_all" ON public.audio_comparisons
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- services & booking_enquiries
CREATE POLICY "services_public_select" ON public.services
  FOR SELECT USING (is_visible = TRUE OR public.is_admin());
CREATE POLICY "services_admin_all" ON public.services
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "booking_enquiries_public_insert" ON public.booking_enquiries
  FOR INSERT WITH CHECK (consent_given = TRUE AND status = 'new');
CREATE POLICY "booking_enquiries_admin_select" ON public.booking_enquiries
  FOR SELECT USING (public.is_admin());
CREATE POLICY "booking_enquiries_admin_update" ON public.booking_enquiries
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "booking_enquiries_admin_delete" ON public.booking_enquiries
  FOR DELETE USING (public.is_admin());

-- website_sections & social_links
CREATE POLICY "website_sections_public_select" ON public.website_sections
  FOR SELECT USING (is_visible = TRUE OR public.is_admin());
CREATE POLICY "website_sections_admin_all" ON public.website_sections
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "social_links_public_select" ON public.social_links
  FOR SELECT USING (is_visible = TRUE OR public.is_admin());
CREATE POLICY "social_links_admin_all" ON public.social_links
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- upload_sessions & audit_logs (strictly admin)
CREATE POLICY "upload_sessions_admin_all" ON public.upload_sessions
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "audit_logs_admin_select" ON public.audit_logs
  FOR SELECT USING (public.is_admin());
CREATE POLICY "audit_logs_admin_insert" ON public.audit_logs
  FOR INSERT WITH CHECK (public.is_admin());
