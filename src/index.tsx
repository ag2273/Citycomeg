import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { bodyLimit } from 'hono/body-limit';
import { secureHeaders } from 'hono/secure-headers';
import { admin } from './admin/routes.tsx';
import { api } from './api.ts';
import type { Env } from './env.ts';
import { langOf, texts } from './shared/i18n.ts';
import { notFound, storefront } from './storefront/routes.tsx';
import { HttpError } from './validate.ts';

const app = new Hono<{ Bindings: Env }>();

app.use(
  secureHeaders({
    contentSecurityPolicy: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'blob:'],
      styleSrc: ["'self'", "'unsafe-inline'"],
      objectSrc: ["'none'"],
      baseUri: ["'none'"],
      frameAncestors: ["'none'"],
      formAction: ["'self'"],
    },
    referrerPolicy: 'strict-origin-when-cross-origin',
  }),
);

/** Cloudflare keeps any answer that doesn't say how long it lasts, so everything except finished pages and files says "never". */
app.use(async (c, next) => {
  await next();
  if (!c.res.headers.has('Cache-Control')) c.header('Cache-Control', 'no-store');
});

/** Trial copies on workers.dev stay out of search engines, so they never compete with the real shop. */
app.use(async (c, next) => {
  await next();
  if (new URL(c.req.url).hostname.endsWith('.workers.dev')) c.header('X-Robots-Tag', 'noindex, nofollow');
});

/** Old addresses ended with a slash; there is one address per page now. */
app.use(async (c, next) => {
  const url = new URL(c.req.url);
  if (c.req.method === 'GET' && url.pathname.length > 1 && url.pathname.endsWith('/')) {
    // Leading slashes collapse too, or "//evil.example/" would redirect to another site.
    return c.redirect(`/${url.pathname.replace(/^\/+|\/+$/g, '')}${url.search}`, 301);
  }
  return next();
});

app.use('/api/*', bodyLimit({ maxSize: 64 * 1024, onError: () => { throw new HttpError(413, 'البيانات أكبر من المسموح'); } }));

app.get('/uploads/*', async (c) => {
  const file = await c.env.IMAGES.get(c.req.path.slice(1));
  if (!file) return c.notFound();
  return c.body(file.body, 200, {
    'Content-Type': file.httpMetadata?.contentType ?? 'application/octet-stream',
    'Cache-Control': 'public, max-age=31536000, immutable',
    ETag: file.httpEtag,
  });
});

app.route('/api', api);
app.route('/admin', admin);
app.route('/', storefront);

app.notFound((c) => (/^\/(?:api|uploads|admin)\//.test(c.req.path) ? c.json({ message: 'غير موجود' }, 404) : notFound(c)));

app.onError((error, c) => {
  if (error instanceof HTTPException) return c.json({ message: error.message }, error.status);
  console.error(error);
  if (/^\/(?:api|admin)\//.test(c.req.path)) return c.json({ message: 'حدث خطأ غير متوقع، أعد المحاولة' }, 500);
  const lang = langOf(c.req.path);
  const { errorTitle, errorText } = texts(lang);
  return c.html(`<!doctype html><html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}"><meta charset="utf-8"><title>${errorTitle}</title><h1>${errorTitle}</h1><p>${errorText}</p></html>`, 500);
});

export default app;
