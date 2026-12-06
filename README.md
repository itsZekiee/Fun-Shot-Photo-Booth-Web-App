# Fun Shot (`funshot`)

A **free, open-source**, dual-column, 4-frame social photobooth for friends and long-distance duos — **created by codewithzeke**.

Person 1 shoots the left column (`L1`–`L4`), unlocks a private `/b/{slug}` link + automated **funshot** invite email, Person 2 pose-matches on the right (`R1`–`R4`) with a horizontally mirrored ghost guide and live frame cutout overlay, and both can customize fonts, upload custom transparent PNG frames, attach a song snippet, and export **PNG / JPG / MP4** entirely in the browser.

No pricing, no booking forms, no checkout flows. Architected for **Vercel** (Serverless + Edge), PostgreSQL (Supabase/Neon), S3/R2, and Resend.

## Quick start (zero config)

```bash
npm install          # also copies ffmpeg.wasm cores into public/ffmpeg
npm run dev          # http://localhost:3000
npm run test:e2e     # runs full end-to-end API, email, custom frame & gating checks
```

With no env vars, local dev runs on **embedded Postgres (PGlite → `.data/pglite`)**, **local object storage (`.data/uploads`)**, and **console-logged transactional email fallback**.

## Production setup

1. **PostgreSQL (Supabase / Neon):** Set `DATABASE_URL`. [`db/schema.sql`](db/schema.sql) is applied idempotently on first request (or run `npm run db:migrate`).
2. **Object Storage (S3 / Cloudflare R2):** Set `S3_*` (see [`.env.example`](.env.example)).
   * Configure bucket **CORS** to allow `PUT` and `GET` from your origin with `Content-Type` so pre-signed uploads and CORS-safe `<canvas>` exports never taint.
   * Raw captures and custom PNG frames stay private behind short-lived pre-signed GET URLs.
3. **Automated Emails (Resend):** Set `RESEND_API_KEY`, `EMAIL_FROM`, and `APP_URL`.
   * `POST /api/sessions/:id/invite-email` sends the *"HI Frenny! You’re invited to join a funshot photobooth! 📸"* email.
   * `POST /api/b/:slug/feedback` (and `POST /api/sessions/:id/feedback`) automatically sends *"Thank you for trying funshot! 💖"* to Person 1 if an email address is on file.
4. **48-Hour Cleanup (Free / Hobby-Compatible Long-Term Architecture):**
   * **Vercel Daily Cron:** Set `CRON_SECRET`; Vercel calls `/api/cron/cleanup` daily (`0 3 * * *` in [`vercel.json`](vercel.json), compatible with the free Hobby plan).
   * **GitHub Actions Hourly Cron (Free):** Set `APP_URL` (e.g. `https://your-site.vercel.app`) and `CRON_SECRET` in **GitHub → Settings → Secrets and variables → Actions** to activate [`.github/workflows/cleanup.yml`](.github/workflows/cleanup.yml) for free hourly cleanup.
   * **R2 / S3 Bucket Lifecycle Rule:** Add a native 2-day (48-hour) expiration rule on the `sessions/` and `frames/custom/` prefixes (leaving `gallery/` untouched) so raw captures are purged at the storage layer automatically.
   * Expired sessions (`expires_at <= NOW()`) are also rejected immediately with `410 Gone` on every request.

## Key Architecture Highlights

| Feature | Implementation |
| --- | --- |
| P2 4-layer viewfinder (`z-0` video + mirror toggle → `z-10` mirrored ghost guide `0–60%` + screen/normal blend → `z-20` `pointer-events-none` slot frame cutout → `z-30` HUD) | [`ColumnShooter.tsx`](src/components/ColumnShooter.tsx), [`render.ts`](src/lib/frames/render.ts) |
| Locked `FrameManifest` + `drawImageCover` aspect-ratio crop math | [`geometry.ts`](src/lib/frames/geometry.ts), [`media.ts`](src/lib/client/media.ts) |
| CORS-safe image loader (`crossOrigin="anonymous"` + SigV4-safe blob fallback) | [`media.ts`](src/lib/client/media.ts) |
| Custom PNG/WebP frame upload (`<= 8 MB`, alignment guides, fill picker) + 7 bundled fonts (`24–72px`, color, alignment) | [`FrameCustomizerControls.tsx`](src/components/FrameCustomizerControls.tsx), [`themes.ts`](src/lib/frames/themes.ts) |
| Automated Resend email templates + dev fallback | [`email.ts`](src/lib/server/email.ts), [`invite-email/route.ts`](src/app/api/sessions/%5Bid%5D/invite-email/route.ts) |
| State machine + `403 Forbidden` invite gate + opt-in gallery rotation + permanent delete | [`booth.ts`](src/lib/server/booth.ts) |
| Client-side PNG / JPG / MP4 (`ffmpeg.wasm` H.264 + AAC, COOP/COEP, single-thread mobile fallback) | [`export.ts`](src/lib/media/export.ts), [`ffmpeg.ts`](src/lib/media/ffmpeg.ts), [`next.config.mjs`](next.config.mjs) |

## License
MIT — created by codewithzeke.
