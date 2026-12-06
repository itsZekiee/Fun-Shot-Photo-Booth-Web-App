// Reads db/schema.sql and (a) emits src/lib/server/schema.generated.ts (`node scripts/migrate.mjs --emit`)
// or (b) applies it to $DATABASE_URL (`node scripts/migrate.mjs`).
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sql = readFileSync(join(root, 'db', 'schema.sql'), 'utf8');

if (process.argv.includes('--emit')) {
  const out = `// AUTO-GENERATED from db/schema.sql by scripts/migrate.mjs --emit. Do not edit.\nexport const SCHEMA_SQL = ${JSON.stringify(sql)};\n`;
  writeFileSync(join(root, 'src', 'lib', 'server', 'schema.generated.ts'), out);
  console.log('schema.generated.ts written');
} else {
  if (!process.env.DATABASE_URL) {
    console.error('Set DATABASE_URL to run the migration.');
    process.exit(1);
  }
  const { default: pg } = await import('pg');
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  await client.query(sql);
  await client.end();
  console.log('Schema applied.');
}
