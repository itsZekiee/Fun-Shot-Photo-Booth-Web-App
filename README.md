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
3. **Automated Emails (Gmail App Password / SMTP or Resend):**
   * **No Custom Domain (Recommended for `*.vercel.app`):** Enable Google 2-Step Verification, generate a 16-character **App Password** at `myaccount.google.com/apppasswords`, and set `GMAIL_USER` + `GMAIL_APP_PASSWORD` (or generic `SMTP_HOST`/`SMTP_USER`/`SMTP_PASS`) in Vercel Environment Variables. This delivers business magic links, friend invites, and thank-you emails to **any** recipient with zero custom domain.
   * **With a Custom Domain (Resend):** Set `RESEND_API_KEY`, `EMAIL_FROM`, and `NEXT_PUBLIC_APP_URL`.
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
| 58mm & 80mm thermal receipt rasterizer (Atkinson / Floyd-Steinberg / Threshold + ISO QR + OS print & WebUSB/BLE ESC/POS) | [`thermal.ts`](src/lib/media/thermal.ts), [`escpos.ts`](src/lib/media/escpos.ts), [`qrcode.ts`](src/lib/media/qrcode.ts), [`ThermalPrintModal.tsx`](src/components/ThermalPrintModal.tsx) |
| Instant self-serve Business Accounts (magic-link auth), scoped venue frames & fullscreen In-Person Kiosk (`/kiosk/[slug]`) | [`business.ts`](src/lib/server/business.ts), [`BusinessDashboard.tsx`](src/components/BusinessDashboard.tsx), [`KioskBooth.tsx`](src/components/KioskBooth.tsx) |

## Business Accounts, Kiosk Mode & Thermal Printing

Fun Shot includes an optional, additive **Business & Kiosk Mode** (enabled by default; set `BUSINESS_MODE_ENABLED=false` to disable):

1. **Instant Self-Serve Signup (`/business/signup`):** Venues (cafés, studios, events, pop-ups) create a kiosk slug immediately (`status = 'ACTIVE'`, no manual approval gate) and sign in via single-use 15-minute magic links (`/business/login` → `/api/business/verify`).
2. **Business Dashboard (`/business`):** Upload a venue logo (`<= 2 MB`), configure default strip text/filters/fonts, upload kiosk-only custom PNG/WebP frames (isolated from `/`), set thermal printer defaults (`58mm` or `80mm`, Atkinson/Floyd-Steinberg/Threshold dithering, contrast bias, QR receipt toggle, auto-reset timer, `solo_4` or `duo_2x4` capture), run a **Test Print**, and track kiosk stats.
3. **In-Person Kiosk (`/kiosk/[slug]`):** Fullscreen attract screen → single-device continuous capture (no email invite prompts) → instant 1-bit dithered thermal preview + color toggle, **Print Receipt** button, scannable QR code to `{APP_URL}/b/{shareSlug}` (fail-safe when a printer is offline), and automatic memory-clearing reset countdown.
4. **Thermal Printer Compatibility:**
   - **Universal OS Print (`window.print()`):** Works on macOS, Windows, ChromeOS, iPadOS, and Safari using dynamic `@page { size: 58mm auto; }` / `80mm auto` rules.
   - **Direct Silent ESC/POS (`GS v 0`):** On Chrome/Edge, progressively enables direct WebUSB and Web Bluetooth receipt printing without a system dialog.

## License
MIT — created by codewithzeke.
