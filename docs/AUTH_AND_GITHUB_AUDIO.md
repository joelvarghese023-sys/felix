# Auth Database & GitHub Audio Hosting Guide

This guide connects **two free-tier production features** to your live Vercel (or Cloudflare Workers) deployment of **musicbyfelix**:

1. **Complete Login, Sign-Up & Listener Database (Supabase PostgreSQL + Auth)**
2. **Push & Stream Audio via GitHub Releases** (no repository bloat, up to **2 GB per file**, supports private repos + seeking)

---

## Part 1 — Complete Login / Sign-Up Database (Supabase Free Tier)

Supabase Free includes PostgreSQL (500 MB), Auth (50,000 MAUs), email verification, password reset, and optional Google OAuth — **no credit card required**.

### Step 1: Create your project
1. Go to [https://supabase.com](https://supabase.com) → **New Project** (pick region closest to Mumbai, e.g. `ap-south-1`).
2. Save the database password somewhere safe.

### Step 2: Run the all-in-one SQL script
1. Open **SQL Editor → New Query** in Supabase.
2. Copy the entire contents of [`supabase/SETUP_ALL_IN_ONE.sql`](../supabase/SETUP_ALL_IN_ONE.sql).
3. Paste and click **Run**.

This idempotently creates all **28 tables**, including:
- `profiles` (user info, display name, theme/visualizer preferences)
- `user_roles` (`listener` by default; strictly locked against self-promotion to `admin`)
- `login_activity` (timestamp + auth provider, own-or-admin RLS)
- `on_auth_user_created` trigger (auto-creates `profiles` + `listener` role on sign-up)
- `on_auth_user_email_updated` trigger (syncs `profiles.email` when a user updates email)
- `trg_profiles_protect_identity` trigger (prevents listeners tampering with `id` or `email`)
- `favourites`, `favourite_albums`, `playlists`, `playlist_tracks`, `listening_history`, `playback_events`, `daily_analytics`, `booking_enquiries`, `tracks`, `audio_assets`, `albums`, `services`, `production_credits`, `audio_comparisons`, `artist_settings`, `website_sections`, `social_links`, `storage_objects`, `upload_sessions`, `audit_logs`

### Step 3: Configure Auth Redirect URLs
In **Supabase → Authentication → URL Configuration**:
- **Site URL:** `https://YOUR-VERCEL-DOMAIN.vercel.app` (or `http://localhost:3000` for local testing)
- **Additional Redirect URLs:**
  - `http://localhost:3000/auth/callback`
  - `http://localhost:3000/reset-password`
  - `https://YOUR-VERCEL-DOMAIN.vercel.app/auth/callback`
  - `https://YOUR-VERCEL-DOMAIN.vercel.app/reset-password`

### Step 4: Add Supabase keys to `.env.local` and Vercel
In **Supabase → Settings → API**, copy:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (**SERVER-ONLY** — never prefix with `NEXT_PUBLIC_`)

Add these to **Vercel → Project Settings → Environment Variables** (and `.env.local` locally), then **Redeploy**.

### Step 5: Promote your single Producer Admin account
1. Sign up once on your live site at `/register` using your producer email (e.g., `ivoryechobyfelix@gmail.com`) and verify the email link.
2. In **Supabase → SQL Editor**, run:
   ```sql
   UPDATE public.user_roles
   SET role = 'admin'
   WHERE user_id = (
     SELECT id FROM auth.users WHERE email = 'ivoryechobyfelix@gmail.com' LIMIT 1
   );
   ```
3. Sign out and sign back in at `/login` — you will be routed straight to `/admin`.

---

## Part 2 — Push Audio Files via GitHub & Call Them on the Website

Instead of committing large MP3/WAV binaries into Git history (which slows clones and hits repository limits), **musicbyfelix** stores audio files as **GitHub Release assets** (up to **2 GB per file**, zero repo bloat) and tracks them in the tiny JSON manifest [`src/lib/data/audio-manifest.json`](../src/lib/data/audio-manifest.json).

The website streams every track through [`/api/github-audio/[slug]`](../src/app/api/github-audio/[slug]/route.ts), which:
- Forwards **`Range`** headers so browsers and WaveSurfer get true **`206 Partial Content`** seeking.
- Supports **private repositories** securely on the server via `GITHUB_AUDIO_TOKEN` (redirects are fetched with `redirect: "manual"` so your token is never sent to GitHub's CDN or exposed to the browser).
- Falls back seamlessly to `public/audio/<file>` during local `localhost:3000` development.
- Automatically renders any **new** audio file you push on `/music` via `getAllSelectedWorks()`.

> **Important privacy / copyright note:** Because the CV notes that original vocal stems from source recordings were retained, keep your GitHub repository **private** (and configure a read-only `GITHUB_AUDIO_TOKEN` in Vercel).

### Option A — Push all audio files with one command (`npm run audio:push`)

1. Put your audio files in `public/audio/` (`.mp3`, `.wav`, `.flac`, `.m4a`, `.aac`, `.ogg`).
2. Create a fine-grained GitHub Personal Access Token (`github.com → Settings → Developer settings → Personal access tokens → Fine-grained tokens`) with:
   - **Repository access:** Only select `felix` (or your dedicated audio repo)
   - **Permissions → Contents:** `Read and write`
3. In PowerShell inside this project:
   ```powershell
   $env:GITHUB_TOKEN="YOUR_FINE_GRAINED_PAT"
   $env:GITHUB_AUDIO_REPO="joelvarghese023-sys/felix"
   $env:GITHUB_AUDIO_TAG="audio-assets"
   npm.cmd run audio:push
   ```
   *(Pass `--dry-run` first if you want to preview without uploading.)*
4. The script creates/updates the `audio-assets` Release, uploads only new or changed files (SHA-256 deduplicated), extracts duration + 240-bin WaveSurfer peaks via FFmpeg, and updates `src/lib/data/audio-manifest.json`.
5. Commit and push the tiny JSON manifest so Vercel redeploys with your live tracks:
   ```powershell
   git add src/lib/data/audio-manifest.json
   git commit -m "chore: update audio manifest"
   git push
   ```

### Option B — Upload audio directly in GitHub UI (zero CLI)

1. Open `https://github.com/joelvarghese023-sys/felix/releases/new`.
2. Tag version: **`audio-assets`** → drag and drop your `.mp3` / `.wav` files into **Attach binaries** → click **Publish release**.
3. The included GitHub Action [`.github/workflows/sync-audio-manifest.yml`](../.github/workflows/sync-audio-manifest.yml) automatically updates `src/lib/data/audio-manifest.json` and commits it to `main`, triggering Vercel to redeploy with the new streams!

### Step 3: Add Vercel Environment Variables (required if repo is **private**)

In **Vercel → Project Settings → Environment Variables**, add:
- `GITHUB_AUDIO_REPO` = `joelvarghese023-sys/felix`
- `GITHUB_AUDIO_TAG` = `audio-assets`
- `GITHUB_AUDIO_TOKEN` = *(fine-grained read-only PAT with `Contents: Read` on that repo — **never** prefix with `NEXT_PUBLIC_`)*

*(If the repo is public, `GITHUB_AUDIO_TOKEN` is optional.)*

Then **Redeploy** Vercel. Check `/api/health` → `capabilities.githubAudio` to confirm `githubHostedCount` and `tokenConfigured: true`.

---

## Scaling Later (Beyond GitHub Releases)
When your catalog grows into 10–100+ GB of high-bitrate masters, you can switch seamlessly to Backblaze B2 (10 GB free, no card) or Cloudflare R2 (10 GB free, $0 egress) via `/admin/tracks` without changing the database schema or player UI.
