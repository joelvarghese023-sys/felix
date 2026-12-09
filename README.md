# musicbyfelix

**Tagline:** *Sound. Crafted with intention.*

A full-stack, production-ready music producer portfolio and audio streaming platform built with Next.js App Router, TypeScript, Tailwind CSS, Supabase (PostgreSQL + Auth + RLS), S3-compatible object storage (Backblaze B2 / Cloudflare R2), WaveSurfer.js, Web Audio API, FFmpeg, Recharts, and OpenNext for Cloudflare Workers.

---

## Core Architecture

- **Framework:** Next.js 16 (App Router, strict TypeScript)
- **Design System:** Minimal editorial luxury — Obsidian Black (`#0A0A0A`), Charcoal (`#191919`), Metallic Gold (`#D4AF37`), Champagne (`#E8D6AE`), Premium Ivory (`#F7F5EF`), Pure White (`#FFFFFF`), `Cormorant Garamond` serif display, `Manrope` sans-serif UI, `JetBrains Mono` technical specs. Default dark mode with persistent light mode.
- **Database & Auth:** Supabase PostgreSQL (27 normalized tables, Row-Level Security across every table, automatic `'listener'` role trigger on signup, server-verified `'admin'` access).
- **Audio Storage & Streaming:** Direct browser-to-storage presigned & multipart uploads via lightweight S3 SigV4 (`aws4fetch`). Private `original_audio/` masters are never publicly readable; `/api/stream/[trackId]` delivers Range-enabled (`206 Partial Content`) inline streams of optimized `streaming_audio/` MP3 files only.
- **Audio Engine & Visuals:** Centralized persistent global audio player, precomputed WaveSurfer.js waveforms, 5-mode Web Audio API frequency/oscilloscope/particle visualizer, and synchronized A/B Before-and-After mixing/mastering comparison player with optional loudness matching.
- **Audio Processing Utility:** Local FFmpeg CLI (`npm run process-audio`) transcodes lossless studio WAV/FLAC/AIFF masters into 320 kbps stereo MP3s, measures integrated LUFS & true peak, extracts embedded artwork, and precomputes 800-point waveform peaks without hitting serverless execution timeouts.

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in your Supabase and S3 storage credentials:
   ```bash
   cp .env.example .env.local
   ```

3. **Apply Supabase database migrations:**
   Run the SQL migrations in `supabase/migrations/` in numeric order (`0001_initial_schema.sql`, `0002_rls_and_functions.sql`, `0003_initial_seed.sql`) via Supabase SQL Editor or Supabase CLI (`supabase db push`).

4. **Initialize the single Producer Administrator account:**
   ```bash
   npm run init-admin -- --email studio@yourdomain.com --name Felix
   ```
   *(Or set `ADMIN_INIT_TOKEN` temporarily and use `/admin/setup` once.)*

5. **Run development server:**
   ```bash
   npm run dev
   ```

6. **Run checks & tests:**
   ```bash
   npm run typecheck
   npm run lint
   npm test
   npm run test:e2e
   ```

---

## Documentation

- [Producer Administrator Guide](docs/ADMIN_GUIDE.md) — Step-by-step operating guide for uploading, FFmpeg processing, publishing, analytics, enquiries, storage guardrails, backups, and scaling to 50–100 GB.
- [Storage & Architecture Notes](docs/ARCHITECTURE_AND_SCALING.md) — Free-tier limits verification, CORS configuration, OpenNext Worker notes, and scaling roadmap.
