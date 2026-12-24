import { Hono, type Context } from 'hono';
import type { ComponentChild } from 'preact';
import { renderToString } from 'preact-render-to-string';
import { readChoices, visibleCategories } from '../browse.ts';
import { loadCatalogue, loadProduct } from '../catalogue.ts';
import type { Env } from '../env.ts';
import { CACHED_PAGE } from '../page-cache.ts';
import { href, langOf } from '../shared/i18n.ts';
import { plainSlug } from '../shared/slug.ts';
import type { PageContext } from './layout.tsx';
import { CartPage, CategoriesPage, HomePage, ListingPage, NotFoundPage, ProductPage, TextPage } from './pages.tsx';

type StoreContext = Context<{ Bindings: Env }>;

export const storefront = new Hono<{ Bindings: Env }>();

async function pageContext(c: StoreContext): Promise<PageContext> {
  const url = new URL(c.req.url);
  const lang = langOf(c.req.path);
  return {
    lang,
    catalogue: await loadCatalogue(c.env.DB),
    origin: url.origin,
    path: ((lang === 'ar' ? url.pathname.slice(3) : url.pathname) || '/') + url.search,
  };
}

const page = (c: StoreContext, content: ComponentChild, status: 200 | 404 = 200) =>
  c.html(`<!doctype html>${renderToString(content as Parameters<typeof renderToString>[0])}`, status, CACHED_PAGE);

export const notFound = async (c: StoreContext) => page(c, <NotFoundPage {...await pageContext(c)} />, 404);

// English pages used to live under /en. Leading slashes collapse, or "/en//evil.example" would redirect to another site.
storefront.get('/en/*', (c) => {
  const { pathname, search } = new URL(c.req.url);
  return c.redirect(`/${pathname.slice(3).replace(/^\/+/, '')}${search}`, 301);
});

for (const prefix of ['', '/ar']) {
  // Listing pages of the old shop: /shop/page/2
  storefront.get(`${prefix}/:list{.+}/page/:number{[0-9]+}`, (c) => c.redirect(`${prefix}/${c.req.param('list')}?page=${c.req.param('number')}`, 301));
  storefront.get(prefix || '/', async (c) => {
    const oldSearch = c.req.query('s');
    if (oldSearch) return c.redirect(`${prefix}/shop?q=${encodeURIComponent(oldSearch)}`, 301);
    return page(c, <HomePage {...await pageContext(c)} />);
  });
  storefront.get(`${prefix}/categories`, async (c) => page(c, <CategoriesPage {...await pageContext(c)} />));
  storefront.get(`${prefix}/cart`, async (c) => page(c, <CartPage {...await pageContext(c)} />));
  storefront.get(`${prefix}/shop`, async (c) => page(c, <ListingPage {...await pageContext(c)} choices={readChoices(new URL(c.req.url).searchParams)} />));

  // The old shop nested some Categories, as in /product-category/wireless/access-point. The last part that names a Category wins.
  storefront.get(`${prefix}/product-category/:path{.+}`, async (c) => {
    const context = await pageContext(c);
    const parts = c.req.param('path').split('/');
    const categories = new Map(visibleCategories(context.catalogue).map((category) => [category.slug, category]));
    const category = categories.get(parts.findLast((part) => categories.has(part)) ?? '');
    if (!category) return notFound(c);
    if (parts.length > 1) return c.redirect(href(context.lang, `/product-category/${category.slug}`), 301);
    return page(c, <ListingPage {...context} category={category} choices={readChoices(new URL(c.req.url).searchParams)} />);
  });

  storefront.get(`${prefix}/product/:slug`, async (c) => {
    const context = await pageContext(c);
    const asked = c.req.param('slug');
    const summary = context.catalogue.visible.find(({ slug }) => slug === plainSlug(asked));
    if (!summary) return notFound(c);
    if (summary.slug !== asked) return c.redirect(href(context.lang, `/product/${summary.slug}`), 301);
    return page(c, <ProductPage {...context} product={await loadProduct(c.env.DB, summary)} />);
  });

  for (const slug of ['about-us', 'faq', 'contact-us', 'privacy-policy']) {
    storefront.get(`${prefix}/${slug}`, async (c) => {
      const context = await pageContext(c);
      const text = await c.env.DB.prepare(`SELECT slug, title_${context.lang} AS title, body_${context.lang} AS body FROM pages WHERE slug = ?`)
        .bind(slug)
        .first<{ slug: string; title: string; body: string }>();
      return text ? page(c, <TextPage {...context} text={text} />) : notFound(c);
    });
  }

  // Addresses from the old shop that have no page of their own any more.
  storefront.get(`${prefix}/checkout`, (c) => c.redirect(`${prefix}/cart`, 301));
  storefront.get(`${prefix}/refund_returns`, (c) => c.redirect(`${prefix}/contact-us`, 301));
}

storefront.get('/robots.txt', (c) => c.text(`User-agent: *\nDisallow: /admin\nDisallow: /api\nSitemap: ${new URL(c.req.url).origin}/sitemap.xml\n`));

storefront.get('/sitemap.xml', async (c) => {
  const { origin } = new URL(c.req.url);
  const catalogue = await loadCatalogue(c.env.DB);
  const paths = [
    '/', '/shop', '/categories', '/about-us', '/faq', '/contact-us', '/privacy-policy',
    ...visibleCategories(catalogue).map(({ slug }) => `/product-category/${slug}`),
    ...catalogue.visible.map(({ slug }) => `/product/${slug}`),
  ];
  const urls = paths.flatMap((path) => [href('en', path), href('ar', path)]).map((path) => `<url><loc>${origin}${encodeURI(path)}</loc></url>`);
  return c.body(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`, 200, { 'Content-Type': 'application/xml', ...CACHED_PAGE });
});
