import { Hono, type Context } from 'hono';
import type { ComponentChild } from 'preact';
import { renderToString } from 'preact-render-to-string';
import { readChoices, visibleCategories } from '../browse.ts';
import { loadCatalogue, loadProduct } from '../catalogue.ts';
import type { Env } from '../env.ts';
import type { Lang } from '../shared/i18n.ts';
import { href } from '../shared/i18n.ts';
import type { PageContext } from './layout.tsx';
import { CartPage, CategoriesPage, HomePage, ListingPage, NotFoundPage, ProductPage, TextPage } from './pages.tsx';

type StoreContext = Context<{ Bindings: Env }>;

export const storefront = new Hono<{ Bindings: Env }>();

const langOf = (c: StoreContext): Lang => (/^\/en(?:\/|$)/.test(c.req.path) ? 'en' : 'ar');

async function pageContext(c: StoreContext): Promise<PageContext> {
  const url = new URL(c.req.url);
  const lang = langOf(c);
  return {
    lang,
    catalogue: await loadCatalogue(c.env.DB),
    origin: url.origin,
    path: ((lang === 'en' ? url.pathname.slice(3) : url.pathname) || '/') + url.search,
  };
}

const page = (c: StoreContext, content: ComponentChild, status: 200 | 404 = 200) => {
  c.header('Cache-Control', 'no-cache');
  return c.html(`<!doctype html>${renderToString(content as Parameters<typeof renderToString>[0])}`, status);
};

export const notFound = async (c: StoreContext) => page(c, <NotFoundPage {...await pageContext(c)} />, 404);

for (const prefix of ['', '/en']) {
  storefront.get(prefix || '/', async (c) => page(c, <HomePage {...await pageContext(c)} />));
  storefront.get(`${prefix}/categories`, async (c) => page(c, <CategoriesPage {...await pageContext(c)} />));
  storefront.get(`${prefix}/cart`, async (c) => page(c, <CartPage {...await pageContext(c)} />));
  storefront.get(`${prefix}/shop`, async (c) => page(c, <ListingPage {...await pageContext(c)} choices={readChoices(new URL(c.req.url).searchParams)} />));

  // The old shop nested some Categories, as in /product-category/wireless/access-point. The last part names the Category.
  storefront.get(`${prefix}/product-category/:path{.+}`, async (c) => {
    const context = await pageContext(c);
    const parts = c.req.param('path').split('/');
    const category = visibleCategories(context.catalogue).find(({ slug }) => slug === parts.at(-1));
    if (!category) return notFound(c);
    if (parts.length > 1) return c.redirect(href(context.lang, `/product-category/${category.slug}`), 301);
    return page(c, <ListingPage {...context} category={category} choices={readChoices(new URL(c.req.url).searchParams)} />);
  });

  storefront.get(`${prefix}/product/:slug`, async (c) => {
    const context = await pageContext(c);
    const summary = context.catalogue.visible.find(({ slug }) => slug === c.req.param('slug'));
    if (!summary) return notFound(c);
    return page(c, <ProductPage {...context} product={await loadProduct(c.env.DB, summary)} />);
  });

  for (const slug of ['about-us', 'faq', 'contact-us']) {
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
    '/', '/shop', '/categories', '/about-us', '/faq', '/contact-us',
    ...visibleCategories(catalogue).map(({ slug }) => `/product-category/${slug}`),
    ...catalogue.visible.map(({ slug }) => `/product/${slug}`),
  ];
  const urls = paths.flatMap((path) => [href('ar', path), href('en', path)]).map((path) => `<url><loc>${origin}${encodeURI(path)}</loc></url>`);
  return c.body(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`, 200, { 'Content-Type': 'application/xml' });
});
