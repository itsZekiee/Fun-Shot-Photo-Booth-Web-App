// Spins up a local Next.js dev server, runs scripts/test-e2e.mjs against it
// (including a real HTTP 403 check on a DRAFT_P1_SHOOTING share_slug), and tears down cleanly.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 3105;
const BASE = `http://127.0.0.1:${PORT}`;
const DRAFT_SLUG = 'drafttest1';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function seedDraft() {
  mkdirSync(join(root, '.data'), { recursive: true });
  const pg = new PGlite(join(root, '.data', 'pglite'));
  await pg.waitReady;
  const schema = readFileSync(join(root, 'db', 'schema.sql'), 'utf8');
  await pg.exec(schema);
  await pg.query(
    `INSERT INTO booth_sessions (share_slug, status, p1_token_hash)
     VALUES ($1, 'DRAFT_P1_SHOOTING', '0000000000000000000000000000000000000000000000000000000000000000')
     ON CONFLICT (share_slug) DO UPDATE SET status = 'DRAFT_P1_SHOOTING', expires_at = NOW() + INTERVAL '48 hours'`,
    [DRAFT_SLUG],
  );
  await pg.close();
}

async function cleanupDraft() {
  const pg = new PGlite(join(root, '.data', 'pglite'));
  await pg.waitReady;
  await pg.query(`DELETE FROM booth_sessions WHERE share_slug = $1`, [DRAFT_SLUG]);
  await pg.query(`DELETE FROM businesses WHERE slug LIKE 'e2e-cafe-%'`);
  await pg.close();
}

async function waitForServer(timeoutMs = 60000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${BASE}/api/music`);
      if (res.ok) return;
    } catch {
      /* still booting */
    }
    await sleep(500);
  }
  throw new Error('Timed out waiting for Next.js dev server');
}

async function main() {
  await seedDraft();
  const nextBin = join(root, 'node_modules', 'next', 'dist', 'bin', 'next');
  const server = spawn(process.execPath, [nextBin, 'dev', '-p', String(PORT), '-H', '127.0.0.1'], {
    cwd: root,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: {
      ...process.env,
      DATABASE_URL: '',
      POSTGRES_URL: '',
      POSTGRES_PRISMA_URL: '',
      RESEND_API_KEY: '',
      GMAIL_USER: '',
      GMAIL_APP_PASSWORD: '',
      SMTP_HOST: '',
      SMTP_USER: '',
      SMTP_PASS: '',
      S3_BUCKET: '',
      S3_BUCKET_NAME: '',
      S3_ACCESS_KEY_ID: '',
      S3_SECRET_ACCESS_KEY: '',
      AWS_ROLE_ARN: '',
      BUSINESS_MODE_ENABLED: 'true',
    },
  });
  let stderr = '';
  server.stderr.on('data', (d) => {
    stderr += d.toString();
  });

  let exitCode = 1;
  try {
    await waitForServer();
    exitCode = await new Promise((resolve) => {
      const test = spawn(process.execPath, [join(root, 'scripts', 'test-e2e.mjs'), BASE, DRAFT_SLUG], {
        cwd: root,
        stdio: 'inherit',
      });
      test.on('close', (code) => resolve(code ?? 1));
    });
  } catch (e) {
    console.error(e);
    if (stderr) console.error('Server stderr:\n', stderr);
  } finally {
    server.kill('SIGTERM');
    await sleep(1000);
    if (!server.killed) server.kill('SIGKILL');
    await sleep(500);
    await cleanupDraft().catch(() => {});
  }
  process.exit(exitCode);
}

main();
