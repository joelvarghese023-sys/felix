# Architecture, Free-Tier Verification & Scaling Notes

## Verified Free-Tier Provider Analysis (₹0/month Baseline)

| Component | Recommended Free Provider | Verified Free Allowance | Billing / Card Requirement | Guardrail |
| :--- | :--- | :--- | :--- | :--- |
| **Database & Auth** | **Supabase Free Tier** | 500 MB Postgres DB, 50,000 MAUs, 5 GB egress | **No credit card required** | Keep project active via regular site checks (Supabase pauses free projects after 7 days of zero DB activity). |
| **Object Storage (S3)** | **Backblaze B2** *(default no-card)* or **Cloudflare R2** | **10 GB storage free** | **B2: No card required for 10 GB.** **R2: Credit card required even for free tier.** | Hard upload quota enforced in `artist_settings.storage_quota_bytes` before presigned URL issuance. |
| **App Hosting** | **Cloudflare Workers + OpenNext** *(subject to 3 MiB gzipped / 10 ms CPU free limits)* or **Vercel Hobby** *(non-commercial)* | **CF Workers Free:** 100k req/day, 10 ms CPU/req, 3 MiB gzipped bundle | **CF Workers Free: No card required** | Server bundle trims heavy AWS SDK in favor of `aws4fetch` (~5 KB) and keeps `recharts`, `wavesurfer.js`, and `motion` client-only. |
| **Email Alerts (Optional)** | **Resend Free Tier** | 3,000 emails/month, 100/day | No card required | Booking enquiries always persist to PostgreSQL even if Resend is unconfigured. |

---

## Object Storage CORS Configuration

Configure your Backblaze B2 or Cloudflare R2 bucket CORS policy so direct browser presigned uploads (`PUT`) and Web Audio API frequency visualization (`GET` / `HEAD` with `Range`) work securely:

```json
[
  {
    "AllowedOrigins": [
      "https://your-production-domain.workers.dev",
      "http://localhost:3000"
    ],
    "AllowedMethods": ["GET", "HEAD", "PUT", "POST", "DELETE"],
    "AllowedHeaders": ["*"],
    "ExposeHeaders": [
      "ETag",
      "Accept-Ranges",
      "Content-Range",
      "Content-Length",
      "Content-Type"
    ],
    "MaxAgeSeconds": 3600
  }
]
```

Note: Public audio playback flows through `/api/stream/[trackId]` which verifies `tracks.status = 'published'`, strips access to `original_audio`, sets `Accept-Ranges: bytes` + `Content-Disposition: inline`, and emits strict CORS headers for the Web Audio `AnalyserNode`.
