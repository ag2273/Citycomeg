import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      { test: { name: 'node', include: ['test/import/**/*.test.ts', 'test/shared/**/*.test.ts'] } },
      {
        plugins: [
          cloudflareTest(async () => ({
            wrangler: { configPath: './wrangler.jsonc' },
            miniflare: {
              bindings: {
                TEST_MIGRATIONS: await readD1Migrations('./migrations'),
                ADMIN_EMAILS: 'boss@example.com, helper@example.com',
                SESSION_SECRET: 'test-session-secret-test-session-secret',
                GOOGLE_CLIENT_ID: 'test-client',
                GOOGLE_CLIENT_SECRET: 'test-secret',
                DEV_LOGIN_EMAIL: '',
              },
            },
          })),
        ],
        test: { name: 'worker', include: ['test/worker/**/*.test.{ts,tsx}'], setupFiles: ['./test/worker/setup.ts'] },
      },
    ],
  },
});
