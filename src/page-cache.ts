import { cache } from 'cloudflare:workers';

const TAG = 'pages';

/**
 * Lets Cloudflare answer with a finished page without running the Worker, which the free plan's CPU limit needs (ADR 0001).
 * Browsers still ask every time. An hour is only the longest a page can stay old if a purge fails.
 */
export const CACHED_PAGE = {
  'Cache-Control': 'no-cache',
  'Cloudflare-CDN-Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
  'Cache-Tag': TAG,
};

/** Drops every finished page. The change is already saved by now, so a failed purge is logged and never reported as a failed save. */
export async function forgetPages(): Promise<void> {
  try {
    const { success, errors } = await cache.purge({ tags: [TAG] });
    if (!success) console.error('Page cache purge failed', errors);
  } catch (error) {
    console.error('Page cache purge failed', error);
  }
}
