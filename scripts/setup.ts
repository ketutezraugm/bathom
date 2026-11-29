import { execSync } from 'node:child_process';
import { copyFileSync, existsSync } from 'node:fs';

if (!existsSync('.env')) {
  copyFileSync('.env.example', '.env');
  console.log('Created .env from .env.example');
}
process.loadEnvFile('.env');

const db = process.env.LOCAL_DB_URL;
if (db) execSync(`npx supabase db reset --db-url "${db}"`, { stdio: 'inherit' });
else console.log('LOCAL_DB_URL is empty: skipped the database seed');
