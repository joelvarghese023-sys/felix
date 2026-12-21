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
