import type { Env } from './env.ts';
import shop from './index.tsx';

const STATIC = /^\/(?:brand|build|fonts|media)\//;
const TYPES: Record<string, string> = { css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', woff2: 'font/woff2', woff: 'font/woff' };

/**
 * The trial copy. It is the same shop, but its static files come from R2 because the token it is deployed with
 * can't upload static assets. The real site uses src/index.tsx and never runs this.
 */
export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (!STATIC.test(pathname)) return shop.fetch(request, env, ctx);
    const file = await env.IMAGES.get(`static${pathname}`, { onlyIf: request.headers });
    if (!file) return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });
    const headers = {
      'Content-Type': TYPES[pathname.split('.').pop()!] ?? 'application/octet-stream',
      'Cache-Control': /^\/(?:build|fonts)\//.test(pathname) ? 'public, max-age=31536000, immutable' : 'public, max-age=86400',
      'X-Content-Type-Options': 'nosniff',
      ETag: file.httpEtag,
    };
    return 'body' in file ? new Response(file.body as ReadableStream, { headers }) : new Response(null, { status: 304, headers });
  },
};
