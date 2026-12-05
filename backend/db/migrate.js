import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from '../src/config/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_DIR = path.join(__dirname, 'migrations');
const SEEDS_DIR = path.join(__dirname, 'seeds');

async function runSqlDir(client, dir, label) {
  const files = (await fs.readdir(dir))
    .filter((f) => f.endsWith('.sql'))
    .sort();

  for (const file of files) {
    const migrationKey = `${label}:${file}`;
    const exists = await client.query(
      'SELECT 1 FROM schema_migrations WHERE name = $1',
      [migrationKey]
    );
    if (exists.rowCount > 0) {
      continue;
    }

    const sql = await fs.readFile(path.join(dir, file), 'utf8');
    console.log(`Running ${migrationKey}...`);
    await client.query('BEGIN');
    try {
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [migrationKey]);
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw new Error(`Failed on ${migrationKey}: ${err.message}`);
    }
  }
}

async function main() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) UNIQUE NOT NULL,
        applied_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await runSqlDir(client, MIGRATIONS_DIR, 'migration');
    if (process.argv.includes('--seed')) {
      await runSqlDir(client, SEEDS_DIR, 'seed');
    }
    console.log('✅ Database migrations completed successfully.');
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('❌ Migration error:', err);
  process.exit(1);
});
