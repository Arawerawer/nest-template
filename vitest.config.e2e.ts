import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // 假的值，測試不會連到真的 Supabase
    env: {
      SUPABASE_URL: 'https://test.supabase.co',
      DATABASE_URL: 'postgresql://test:test@127.0.0.1:1/test',
    },
  },
});
