import { applyD1Migrations, env } from 'cloudflare:test';
import { beforeEach } from 'vitest';
import { seed } from './support.ts';

await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
beforeEach(seed);
