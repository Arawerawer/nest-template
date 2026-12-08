import { existsSync } from 'node:fs';
import { defineConfig } from 'drizzle-kit';

if (existsSync('.env')) process.loadEnvFile('.env');

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/modules/**/*.table.ts',
  out: './drizzle',
  // migration 走 Session pooler（5432），不走 Nest 執行時用的 6543
  dbCredentials: { url: process.env.MIGRATION_DATABASE_URL ?? '' },
});
