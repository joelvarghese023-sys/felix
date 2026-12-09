# Producer Administrator Guide — musicbyfelix

This guide explains how to operate every feature of the **musicbyfelix** studio platform without editing code.

---

## 1. Accessing & Logging Into `/admin`

1. Visit `/login` on your live website (or `/admin` directly, which redirects unauthenticated requests to `/login`).
2. Sign in with the initialized producer administrator email and password.
3. Click **Studio Admin** in the top navigation bar.

### First-Time Administrator Initialization (Only Once)
Never hardcode credentials. Initialize the sole administrator via either:
- **CLI (recommended):**
  ```bash
  npm run init-admin -- --email your-email@domain.com --name Felix
  ```
- **Web Setup Page:** Set a long random `ADMIN_INIT_TOKEN` in your server environment, visit `/admin/setup`, create the administrator account, and immediately clear/remove `ADMIN_INIT_TOKEN` afterwards.

---

## 2. Uploading Music & Processing Original Audio

1. Open **Admin → Tracks & Audio Upload** (`/admin/tracks`).
2. Drag and drop one or multiple audio files (`MP3`, `WAV`, `FLAC`, `M4A`, `AAC`, `AIFF`) into the upload box.
   - Files under 20 MB upload via a single presigned PUT directly to your cloud storage bucket.
   - Larger studio masters upload via **multipart chunked upload** with live per-file progress, cancel/abort cleanup, and retry controls.
   - Uploads are checked against your free-tier storage quota before starting.
3. **Why FFmpeg Processing Is Required for Studio Masters:**
   Serverless platforms (Cloudflare Workers free tier) cannot execute long-running audio transcoding of large WAV/FLAC/AIFF files. Original masters are kept **100% private** in `original-audio/`, and you generate the optimized 320 kbps streaming MP3 + precomputed waveform peaks using the included local FFmpeg utility:
   - Ensure FFmpeg is installed locally (`ffmpeg -version`).
   - Copy the command for a specific track from the table (`Terminal` icon), or process all pending tracks at once:
     ```bash
     npm run process-audio -- --pending
     ```
   - For small already-compressed MP3/M4A files, you can optionally click the **Quick Prepare** (wand icon) button in `/admin/tracks` to generate waveform peaks in the browser.

---

## 3. Publishing Tracks

Tracks cannot be published until an optimized `streaming` asset is attached (enforced by both the API and a PostgreSQL trigger).
1. In `/admin/tracks`, click the **Edit (pencil)** icon on a `Ready` track to fill in title, genre, mood, BPM, key, release date, composer, producer, mixing/mastering engineers, ISRC, copyright, and external links.
2. Upload cover artwork using the **Image** icon.
3. Click **Preview (Play)** to verify audio playback in the persistent player.
4. Click **Publish** (or select multiple ready tracks and click **Bulk Publish**).

---

## 4. Creating Albums, EPs & Singles

1. Go to **Admin → Albums & Releases** (`/admin/albums`).
2. Click **New Release**, choose type (`Single`, `EP`, `Album`, or `Compilation`), upload cover art, and save.
3. Click **Edit & Order Tracks** on the saved release to attach tracks and arrange track numbering using the up/down arrows.
4. Change status to **Published**.

---

## 5. Creating Editorial Playlists

1. Go to **Admin → Editorial Playlists** (`/admin/playlists`).
2. Click **Create Playlist**, enter title/description/artwork, check **Publicly Visible** (and **Featured on Homepage** if desired), and save.
3. Click **Manage Tracks** to add tracks and sequence their playback order.

---

## 6. Managing Production Credits

1. Go to **Admin → Production Credits** (`/admin/credits`).
2. Add project title, artist/client name, year, comma-separated credit roles (`Music Production, Composition, Mixing, Mastering, Recording, Sound Design, Instrumentation, Background Scores`), optional artwork, external link, and optional link to a playable track in your catalogue.

---

## 7. Creating Before & After Audio Comparisons

1. Go to **Admin → A/B Mix Comparisons** (`/admin/comparisons`).
2. Click **New A/B Showcase**.
3. Upload the **Before (Unprocessed Mix)** stream and **After (Mixed & Mastered)** stream (browser-ready MP3/AAC/M4A recommended for instant playback).
4. Optionally enter measured `Before LUFS`, `After LUFS`, and a `Loudness Match Offset (dB)` (e.g. `-6.5` if the mastered version is 6.5 LUFS louder) so visitors can toggle cleanly between Loudness-Matched and Original-Level A/B listening.
5. Set status to **Published** — it will appear on `/studio#comparisons` (and on the homepage if marked Featured).

---

## 8. Updating Website Content & Branding

1. Go to **Admin → Website Content** (`/admin/content`).
2. Edit Artist Name, Wordmark, Tagline, Accent Hex Colours, Hero Image, Profile Photo, Biographies, Production Philosophy, Section Visibility checkboxes, SEO Title/Description, Footer Text, and Social Media Links.
3. Click **Save All Changes** — updates take effect immediately across the public site.

---

## 9. Analytics, Enquiries & Storage Monitoring

- **Analytics (`/admin`):** Filter real qualified plays (`>= 30s` active playback or completion for `< 30s` tracks), total listening time, completion rate, popular tracks, and trends by Today, 7d, 30d, 90d, or Custom dates.
- **Enquiries (`/admin/enquiries`):** Search and filter booking enquiries by status (`New`, `Contacted`, `In Discussion`, `Confirmed`, `Completed`, `Rejected`, `Archived`), record internal notes, reply directly via email, or export a sanitized CSV report.
- **Storage (`/admin/storage`):** Monitor bytes used per category (`Original Audio`, `Streaming Audio`, `Artwork`, `Artist Photos`, `A/B Comparisons`, `Temp/Pending`) against your configured quota, and click **Run Orphan & Temp Cleanup** to remove abandoned multipart uploads.

---

## 10. Updating, Custom Domains, Backups & Scaling to 50–100 GB

### Updating the Website
Push commits to the `main` branch on GitHub. The `.github/workflows/ci.yml` pipeline validates TypeScript, ESLint, unit/integration tests, and Next.js build automatically, and `deploy.yml` (when enabled) deploys to Cloudflare Workers.

### Custom Domain Setup (Later)
- **Cloudflare Workers:** In Cloudflare Dashboard → Workers & Pages → `musicbyfelix` → Settings → Domains & Routes → Add Custom Domain (`musicbyfelix.com`).
- Update `NEXT_PUBLIC_APP_URL` in environment secrets and add the custom domain to Supabase Auth → URL Configuration → Site URL & Redirect URLs, plus your object storage CORS `AllowedOrigins`.

### Backing Up Database & Original Audio
- **Database Backup:** Run `pg_dump` against your Supabase Postgres connection string (Database Settings → Connection String):
  ```bash
  pg_dump "$SUPABASE_DB_URL" --clean --if-exists --format=custom -f "musicbyfelix-db-$(date +%F).dump"
  ```
- **Original Audio Backup:** Use `rclone` with your S3/B2/R2 credentials to mirror `original-audio/` to an external drive or secondary backup bucket:
  ```bash
  rclone sync b2:musicbyfelix-media/original-audio ./backups/original-audio
  ```

### Restoring the Application
1. Provision a fresh Supabase project and apply `supabase/migrations/0001..0003.sql` (or restore via `pg_restore`).
2. Restore media objects to your S3 bucket (`rclone copy`).
3. Configure `.env` secrets on your hosting provider and deploy from GitHub.

### Upgrading Storage to 50–100 GB
1. Stay free up to **10 GB** (Backblaze B2 free 10 GB with no card required, or Cloudflare R2 free 10 GB with card on file).
2. To scale to **50–100 GB**:
   - **Backblaze B2:** Add billing in Backblaze Console (~$0.006/GB/mo ≈ **$0.30–$0.60/month** for 50–100 GB; pair with Cloudflare CDN Bandwidth Alliance for free egress).
   - **Cloudflare R2:** Enable R2 pay-as-you-go (~$0.015/GB/mo above 10 GB free ≈ **$0.60–$1.35/month** for 50–100 GB with $0 egress fees).
3. Update `STORAGE_QUOTA_BYTES` in `.env` and `Admin → Content` (`107374182400` for 100 GB).
