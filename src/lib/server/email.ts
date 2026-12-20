// Transactional email pipeline supporting:
// 1) Gmail App Password / generic SMTP via nodemailer (sends to ANY recipient with NO custom domain needed on Vercel)
// 2) Resend (https://resend.com) for verified custom domains
// 3) Clean zero-config dev console fallback when no provider env vars are set.

import { ApiError } from './http';
import { resolveServerOrigin } from '../inviteUrl';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SANDBOX_FROM = 'funshot <onboarding@resend.dev>';

export function isValidEmail(email: unknown): email is string {
  return typeof email === 'string' && email.trim().length <= 255 && EMAIL_RE.test(email.trim());
}

export function normalizeEmail(email: unknown): string | null {
  if (!isValidEmail(email)) return null;
  return email.trim().toLowerCase();
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

export function resolveAppUrl(originHint?: string | null) {
  return resolveServerOrigin(originHint);
}

export interface EmailResult {
  sent: boolean;
  provider: 'smtp' | 'resend' | 'dev-log';
  id?: string;
}

interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
}

function getSmtpConfig(): SmtpConfig | null {
  const gmailUser = process.env.GMAIL_USER?.trim();
  const gmailPass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, '').trim();
  if (gmailUser && gmailPass) {
    const customFrom = process.env.SMTP_FROM?.trim();
    return {
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      user: gmailUser,
      pass: gmailPass,
      from: customFrom || `Fun Shot <${gmailUser}>`,
    };
  }

  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  if (host && user && pass) {
    const port = Number(process.env.SMTP_PORT ?? 587) || 587;
    const secureRaw = process.env.SMTP_SECURE?.trim().toLowerCase();
    const secure = secureRaw ? secureRaw === 'true' || secureRaw === '1' : port === 465;
    const from = process.env.SMTP_FROM?.trim() || process.env.EMAIL_FROM?.trim() || `Fun Shot <${user}>`;
    return { host, port, secure, user, pass, from };
  }
  return null;
}

async function sendViaSmtp(
  cfg: SmtpConfig,
  payload: { to: string; subject: string; html: string; text: string },
): Promise<EmailResult> {
  const nodemailer = await import('nodemailer');
  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: { user: cfg.user, pass: cfg.pass },
  });
  try {
    const info = await transporter.sendMail({
      from: cfg.from,
      to: payload.to,
      subject: payload.subject,
      html: payload.html,
      text: payload.text,
    });
    return { sent: true, provider: 'smtp', id: info.messageId };
  } catch (e: any) {
    const msg = typeof e?.message === 'string' ? e.message.slice(0, 220) : 'SMTP delivery failed';
    throw new ApiError(502, `Email delivery failed: ${msg}`);
  }
}

async function sendViaResend(apiKey: string, from: string, payload: { to: string; subject: string; html: string; text: string }) {
  return fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [payload.to],
      subject: payload.subject,
      html: payload.html,
      text: payload.text,
    }),
  });
}

async function deliver(payload: { to: string; subject: string; html: string; text: string }): Promise<EmailResult> {
  // 1) Prefer Gmail / generic SMTP when configured (works on Vercel with NO custom domain!)
  const smtp = getSmtpConfig();
  if (smtp) {
    return sendViaSmtp(smtp, payload);
  }

  // 2) Resend API
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const configuredFrom = process.env.EMAIL_FROM?.trim() || SANDBOX_FROM;

  if (!apiKey) {
    console.info(
      `[funshot:email:dev-fallback] To=${payload.to} | Subject="${payload.subject}"\n--- TEXT ---\n${payload.text}\n------------`,
    );
    return { sent: true, provider: 'dev-log' };
  }

  let res = await sendViaResend(apiKey, configuredFrom, payload);
  let rawText = res.ok ? '' : await res.text().catch(() => '');

  // If a custom EMAIL_FROM domain isn't verified yet on Resend, automatically retry with Resend's sandbox sender
  if (!res.ok && configuredFrom !== SANDBOX_FROM && /domain is not verified/i.test(rawText)) {
    console.warn(`[funshot:email] "${configuredFrom}" domain unverified in Resend; retrying with ${SANDBOX_FROM}`);
    res = await sendViaResend(apiKey, SANDBOX_FROM, payload);
    rawText = res.ok ? '' : await res.text().catch(() => '');
  }

  if (!res.ok) {
    let reason = rawText.slice(0, 220);
    try {
      const parsed = JSON.parse(rawText) as { message?: string };
      if (parsed?.message) reason = parsed.message;
    } catch {
      /* keep raw text */
    }
    throw new ApiError(res.status >= 400 && res.status < 500 ? 422 : 502, `Email delivery failed: ${reason}`);
  }
  const data = (await res.json().catch(() => ({}))) as { id?: string };
  return { sent: true, provider: 'resend', id: data.id };
}

/**
 * Automated Person 2 Invite Email — triggered once Person 1 locks L1–L4 (READY_TO_SHARE).
 */
export async function sendPartnerInviteEmail(opts: {
  to: string;
  shareSlug: string;
  senderName?: string | null;
  originHint?: string | null;
}): Promise<EmailResult> {
  const appUrl = resolveAppUrl(opts.originHint);
  const boothUrl = `${appUrl}/b/${opts.shareSlug}`;
  const friendNote = opts.senderName?.trim()
    ? `${escapeHtml(opts.senderName.trim())} already took their 4 poses on <strong>funshot</strong>—now it’s your turn to jump in, match their poses side-by-side, and complete your dual photo strip!`
    : `Your friend already took their 4 poses on <strong>funshot</strong>—now it’s your turn to jump in, match their poses side-by-side, and complete your dual photo strip!`;
  const friendNoteText = opts.senderName?.trim()
    ? `${opts.senderName.trim()} already took their 4 poses on funshot—now it’s your turn to jump in, match their poses side-by-side, and complete your dual photo strip!`
    : `Your friend already took their 4 poses on funshot—now it’s your turn to jump in, match their poses side-by-side, and complete your dual photo strip!`;

  const subject = 'HI Frenny! You’re invited to join a funshot photobooth! 📸';

  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:32px 16px;background:#FAF8F5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1A1A1A;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E5E0D8;border-radius:20px;overflow:hidden;">
      <tr>
        <td style="padding:28px 32px;border-bottom:1px solid #E5E0D8;background:#FAF8F5;">
          <span style="font-size:13px;font-weight:700;letter-spacing:0.36em;text-transform:uppercase;color:#1A1A1A;">FUN SHOT</span>
          <span style="float:right;font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#737373;">funshot invite</span>
        </td>
      </tr>
      <tr>
        <td style="padding:36px 32px;">
          <h1 style="margin:0 0 16px;font-family:Georgia,'Times New Roman',serif;font-size:28px;line-height:1.25;font-weight:600;color:#1A1A1A;">
            HI Frenny! You’re invited to join on a photobooth with your friend!
          </h1>
          <p style="margin:0 0 28px;font-size:15px;line-height:1.65;color:#4A453F;">
            ${friendNote}
          </p>
          <p style="margin:0 0 24px;">
            <a href="${boothUrl}" style="display:inline-block;background:#1A1A1A;color:#FFFFFF;text-decoration:none;font-size:13px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;padding:15px 28px;border-radius:999px;">
              Click the link to open the photobooth!
            </a>
          </p>
          <p style="margin:0;font-size:13px;line-height:1.6;color:#737373;">
            Or paste this link into your browser:<br />
            <a href="${boothUrl}" style="color:#1A1A1A;word-break:break-all;">${boothUrl}</a>
          </p>
        </td>
      </tr>
      <tr>
        <td style="padding:20px 32px;border-top:1px solid #E5E0D8;background:#FAF8F5;font-size:12px;color:#737373;">
          Sent via <strong>funshot</strong> • Free &amp; Open Source Dual-Column Photobooth • created by codewithzeke
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    'HI Frenny! You’re invited to join on a photobooth with your friend!',
    '',
    friendNoteText,
    '',
    `Click the link to open the photobooth!: ${boothUrl}`,
    '',
    'Sent via funshot • Free & Open Source Dual-Column Photobooth • created by codewithzeke',
  ].join('\n');

  return deliver({ to: opts.to, subject, html, text });
}

/**
 * Automated Post-Feedback Thank-You Email to Person 1.
 */
export async function sendHostThankYouEmail(opts: {
  to: string;
  shareSlug: string;
  displayName?: string | null;
  publishedToGallery: boolean;
  originHint?: string | null;
}): Promise<EmailResult> {
  const appUrl = resolveAppUrl(opts.originHint);
  const boothUrl = `${appUrl}/b/${opts.shareSlug}`;
  const galleryUrl = `${appUrl}/#gallery`;
  const greeting = opts.displayName?.trim() ? `Hi ${escapeHtml(opts.displayName.trim())},` : 'Hi friend,';
  const greetingText = opts.displayName?.trim() ? `Hi ${opts.displayName.trim()},` : 'Hi friend,';

  const subject = 'Thank you for trying funshot! 💖';
  const galleryHtml = opts.publishedToGallery
    ? `<p style="margin:0 0 22px;padding:14px 16px;background:#FAF8F5;border:1px solid #E5E0D8;border-radius:12px;font-size:13px;line-height:1.6;color:#4A453F;">
         You also opted into the <strong>funshot</strong> Community Gallery—your strip is now live at <a href="${galleryUrl}" style="color:#1A1A1A;">${galleryUrl}</a>.
       </p>`
    : '';
  const galleryText = opts.publishedToGallery
    ? `\nYou also opted into the funshot Community Gallery—your strip is now live at ${galleryUrl}.\n`
    : '';

  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:32px 16px;background:#FAF8F5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1A1A1A;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E5E0D8;border-radius:20px;overflow:hidden;">
      <tr>
        <td style="padding:28px 32px;border-bottom:1px solid #E5E0D8;background:#FAF8F5;">
          <span style="font-size:13px;font-weight:700;letter-spacing:0.36em;text-transform:uppercase;color:#1A1A1A;">FUN SHOT</span>
        </td>
      </tr>
      <tr>
        <td style="padding:36px 32px;">
          <p style="margin:0 0 12px;font-size:14px;color:#737373;">${greeting}</p>
          <h1 style="margin:0 0 16px;font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.25;font-weight:600;color:#1A1A1A;">
            Thank you for trying funshot! 💖
          </h1>
          <p style="margin:0 0 24px;font-size:15px;line-height:1.65;color:#4A453F;">
            Thank you for using and trying the website—your honest feedback and taking the time to try my project is very much appreciated!
          </p>
          ${galleryHtml}
          <p style="margin:0 0 22px;">
            <a href="${boothUrl}" style="display:inline-block;background:#1A1A1A;color:#FFFFFF;text-decoration:none;font-size:13px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;padding:14px 26px;border-radius:999px;">
              View or re-download your strip
            </a>
          </p>
          <p style="margin:0;font-size:13px;line-height:1.6;color:#737373;">
            Reminder: raw captures stay available for 48 hours before automatic cleanup.<br />
            Direct link: <a href="${boothUrl}" style="color:#1A1A1A;word-break:break-all;">${boothUrl}</a>
          </p>
        </td>
      </tr>
      <tr>
        <td style="padding:20px 32px;border-top:1px solid #E5E0D8;background:#FAF8F5;font-size:12px;color:#737373;">
          With gratitude, <strong>funshot</strong> • created by codewithzeke
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    greetingText,
    '',
    'Thank you for using and trying the website—your honest feedback and taking the time to try my project is very much appreciated!',
    galleryText,
    `View or re-download your completed strip (available for 48 hours before automatic cleanup): ${boothUrl}`,
    '',
    'With gratitude, funshot • created by codewithzeke',
  ].join('\n');

  return deliver({ to: opts.to, subject, html, text });
}

/**
 * Business Account Passwordless Magic-Link Email (15-minute single-use token).
 * Works with Resend in production and console fallback in zero-config local dev.
 */
export async function sendBusinessMagicLinkEmail(opts: {
  to: string;
  businessName: string;
  slug: string;
  token: string;
  isSignup: boolean;
  originHint?: string | null;
}): Promise<EmailResult & { verifyUrl: string }> {
  const appUrl = resolveAppUrl(opts.originHint);
  const verifyUrl = `${appUrl}/api/business/verify?token=${encodeURIComponent(opts.token)}`;
  const safeName = escapeHtml(opts.businessName);
  const safeSlug = escapeHtml(opts.slug);

  const subject = opts.isSignup
    ? `Verify & open your Fun Shot kiosk (${opts.businessName})`
    : `Your Fun Shot Business sign-in link (${opts.businessName})`;

  const heading = opts.isSignup
    ? `Welcome to Fun Shot Business, ${safeName}!`
    : `Sign in to ${safeName}`;

  const intro = opts.isSignup
    ? `Your kiosk at <strong>/kiosk/${safeSlug}</strong> is active immediately. Click the button below to verify your email and open your business dashboard.`
    : `Click the one-time magic link below to sign in to your <strong>${safeName}</strong> Fun Shot dashboard. This link expires in 15 minutes.`;

  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:32px 16px;background:#F8F9FA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#2B3033;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E7ECEE;">
      <tr>
        <td style="padding:24px 32px;border-bottom:1px solid #E7ECEE;background:#F8F9FA;">
          <span style="font-size:12px;font-weight:700;letter-spacing:0.32em;text-transform:uppercase;color:#2B3033;">FUN SHOT</span>
          <span style="float:right;font-size:10px;letter-spacing:0.22em;text-transform:uppercase;color:#1F6E73;">Business Kiosk</span>
        </td>
      </tr>
      <tr>
        <td style="padding:36px 32px;">
          <h1 style="margin:0 0 14px;font-family:Georgia,'Times New Roman',serif;font-size:24px;line-height:1.3;font-weight:600;color:#2B3033;">
            ${heading}
          </h1>
          <p style="margin:0 0 26px;font-size:14px;line-height:1.7;color:#555E63;">
            ${intro}
          </p>
          <p style="margin:0 0 24px;">
            <a href="${verifyUrl}" style="display:inline-block;background:#1F6E73;color:#FFFFFF;text-decoration:none;font-size:12px;font-weight:600;letter-spacing:0.18em;text-transform:uppercase;padding:14px 28px;">
              Open Business Dashboard
            </a>
          </p>
          <p style="margin:0;font-size:12px;line-height:1.65;color:#727B80;">
            Or copy and paste this link (single-use, expires in 15 minutes):<br />
            <a href="${verifyUrl}" style="color:#1F6E73;word-break:break-all;">${verifyUrl}</a>
          </p>
        </td>
      </tr>
      <tr>
        <td style="padding:18px 32px;border-top:1px solid #E7ECEE;background:#F8F9FA;font-size:11px;color:#727B80;">
          Fun Shot Business &amp; Kiosk Mode • If you didn't request this link, you can safely ignore this email.
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    opts.isSignup ? `Welcome to Fun Shot Business, ${opts.businessName}!` : `Sign in to ${opts.businessName}`,
    '',
    opts.isSignup
      ? `Your kiosk at /kiosk/${opts.slug} is active immediately. Verify your email and open your dashboard:`
      : `Use this single-use sign-in link (expires in 15 minutes):`,
    verifyUrl,
    '',
    'Fun Shot Business & Kiosk Mode',
  ].join('\n');

  const res = await deliver({ to: opts.to, subject, html, text });
  return { ...res, verifyUrl };
}
