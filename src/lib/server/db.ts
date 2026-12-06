import { ApiError } from './http';
import { SCHEMA_SQL } from './schema.generated';

export type Row = Record<string, any>;

export interface Db {
  query<T = Row>(text: string, params?: unknown[]): Promise<T[]>;
  exec(text: string): Promise<void>;
  mode: 'postgres' | 'pglite';
}

const SEED_TRACKS = [
  ['00000000-0000-4000-8000-000000000001', 'Polaroid Daydream', 'Fun Shot Originals', 'dreamy', 32, '/music/polaroid-daydream.wav'],
  ['00000000-0000-4000-8000-000000000002', 'Pixel Heartbeat', 'Fun Shot Originals', 'playful', 32, '/music/pixel-heartbeat.wav'],
  ['00000000-0000-4000-8000-000000000003', 'Chrome Sunset', 'Fun Shot Originals', 'retro', 32, '/music/chrome-sunset.wav'],
  ['00000000-0000-4000-8000-000000000004', 'Candy Pop Hop', 'Fun Shot Originals', 'upbeat', 32, '/music/candy-pop-hop.wav'],
] as const;

const g = globalThis as unknown as { __funshotDb?: Promise<Db> };

async function init(): Promise<Db> {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL;
  let db: Db;

  if (url) {
    const { Pool } = await import('pg');
    const isLocal = /localhost|127\.0\.0\.1|::1/i.test(url) || /sslmode=disable/i.test(url);
    const pool = new Pool({
      connectionString: url,
      max: 3,
      ...(isLocal ? {} : { ssl: { rejectUnauthorized: false } }),
    });
    pool.on('connect', (c) => {
      c.query("SET TIME ZONE 'UTC'").catch(() => {});
    });
    db = {
      mode: 'postgres',
      query: async (t, p) => (await pool.query(t, p as any[])).rows,
      exec: async (t) => {
        await pool.query(t);
      },
    };
  } else if (process.env.NODE_ENV === 'production') {
    throw new ApiError(503, 'Database not configured: add DATABASE_URL (or connect Neon/Supabase Postgres) in Vercel Environment Variables.');
  } else {
    // Zero-config local dev: embedded real Postgres (WASM) persisted to ./.data/pglite
    const { mkdirSync } = await import('node:fs');
    mkdirSync('./.data', { recursive: true });
    const { PGlite } = await import('@electric-sql/pglite');
    const pg = new PGlite('./.data/pglite');
    await pg.waitReady;
    db = {
      mode: 'pglite',
      query: async (t, p) => (await pg.query(t, p as any[])).rows as any[],
      exec: async (t) => {
        await pg.exec(t);
      },
    };
  }

  await db.exec(SCHEMA_SQL);
  for (const [id, title, artist, mood, dur, audio] of SEED_TRACKS) {
    await db.query(
      `INSERT INTO music_tracks (id, title, artist, mood_tag, duration_sec, audio_url)
       VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (id) DO NOTHING`,
      [id, title, artist, mood, dur, audio],
    );
  }
  return db;
}

export function getDb(): Promise<Db> {
  if (!g.__funshotDb) {
    g.__funshotDb = init().catch((e) => {
      g.__funshotDb = undefined; // allow retry
      throw e;
    });
  }
  return g.__funshotDb;
}
