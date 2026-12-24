import type { ComponentChildren } from 'preact';
import { visibleCategories } from '../browse.ts';
import type { Catalogue } from '../catalogue.ts';
import assets from '../generated/assets.json';
import { href, texts, type Lang } from '../shared/i18n.ts';
import { whatsAppLink } from '../shared/phone.ts';
import { Icon } from '../shared/ui.tsx';

export interface PageContext {
  lang: Lang;
  catalogue: Catalogue;
  /** Site address without a trailing slash, such as https://www.citycomeg.com */
  origin: string;
  /** Page address without the language prefix, such as /product/dgs-f1024?page=2 */
  path: string;
}

interface LayoutProps extends PageContext {
  title: string;
  description?: string;
  image?: string | null;
  /** Keeps a page out of search engines. */
  unlisted?: boolean;
  data?: unknown;
  children: ComponentChildren;
}

const NAV_CATEGORIES = 8;

export function Layout({ lang, catalogue, origin, path, title, description, image, unlisted, data, children }: LayoutProps) {
  const t = texts(lang);
  const { content } = catalogue;
  const nav = visibleCategories(catalogue).slice(0, NAV_CATEGORIES);
  const other: Lang = lang === 'ar' ? 'en' : 'ar';
  // Later pages of a list are pages of their own; any other parameter only changes how a page is shown.
  const [plainPath, parameters] = path.split('?');
  const number = Number(new URLSearchParams(parameters).get('page'));
  const canonicalPath = plainPath + (number > 1 ? `?page=${number}` : '');
  return (
    <html lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{title}</title>
        {description && <meta name="description" content={description} />}
        {unlisted ? (
          <meta name="robots" content="noindex" />
        ) : (
          <>
            <link rel="canonical" href={origin + href(lang, canonicalPath)} />
            <link rel="alternate" hreflang="ar" href={origin + href('ar', canonicalPath)} />
            <link rel="alternate" hreflang="en" href={origin + href('en', canonicalPath)} />
            <link rel="alternate" hreflang="x-default" href={origin + href('en', canonicalPath)} />
          </>
        )}
        <meta property="og:title" content={title} />
        {description && <meta property="og:description" content={description} />}
        <meta property="og:image" content={origin + (image ?? '/brand/share.jpg')} />
        <meta name="theme-color" content="#121B31" />
        <link rel="icon" href="/brand/icon.png" />
        <link rel="preload" as="font" type="font/woff2" crossorigin="anonymous" href={`/fonts/plex-${lang === 'ar' ? 'arabic' : 'latin'}-400.woff2`} />
        <link rel="stylesheet" href={assets.site} />
        <script type="module" src={assets.store} />
        {data !== undefined && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />}
      </head>
      <body>
        <a class="skip" href="#main">{t.skip}</a>
        <header class="header">
          <div class="topbar">
            <div class="wrap">
              <span>{t.distributor}</span>
              <div class="topbar-end">
                <span class="topbar-hours">{content.hours[lang]}</span>
                <a dir="ltr" class="topbar-phone" href={`tel:${content.whatsapp}`}>{content.whatsapp}</a>
                <a lang={other} href={href(other, path)}>{t.otherLanguage}</a>
              </div>
            </div>
          </div>
          <div class="wrap header-main">
            <button type="button" class="icon-button menu-button" aria-label={t.menu} aria-expanded="false" aria-controls="nav" data-menu><Icon name="menu" size={24} /></button>
            <a class="logo" href={href(lang, '/')}><img src="/brand/logo.png" alt={t.brandName} width="222" height="52" /></a>
            <form class="search" role="search" action={href(lang, '/shop')}>
              <Icon name="search" />
              <input type="search" name="q" aria-label={t.search} placeholder={t.searchPlaceholder} />
              <button type="submit">{t.search}</button>
            </form>
            <a class="cart-link" href={href(lang, '/cart')}>
              <Icon name="cart" size={24} />
              <span class="cart-word">{t.cart}</span>
              <span class="cart-count" data-cart-count hidden>0</span>
            </a>
          </div>
          <nav id="nav" class="nav" aria-label={t.categories}>
            <div class="wrap">
              <a class="nav-all" href={href(lang, '/categories')}><Icon name="menu" /><span>{t.allCategories}</span></a>
              {nav.map((category) => <a href={href(lang, `/product-category/${category.slug}`)}>{lang === 'ar' ? category.nameAr : category.nameEn}</a>)}
            </div>
          </nav>
        </header>
        <main id="main">{children}</main>
        <footer class="footer">
          <div class="wrap">
            <div class="footer-columns">
              <div>
                <img src="/brand/logo-white.png" alt={t.brandName} width="222" height="52" loading="lazy" />
                <p>{t.tagline}</p>
              </div>
              <div><h2>{t.office}</h2><p>{content.office[lang]}</p></div>
              <div><h2>{t.showroom}</h2><p>{content.showroom[lang]}</p></div>
              <div>
                <h2>{t.contact}</h2>
                <ul>
                  <li><a href={whatsAppLink(content.whatsapp)}>{t.whatsapp} <bdi dir="ltr">{content.whatsapp}</bdi></a></li>
                  {content.mobile && <li><a dir="ltr" href={`tel:${content.mobile}`}>{content.mobile}</a></li>}
                  {content.landline && <li><a dir="ltr" href={`tel:${content.landline.replace(/\s/g, '')}`}>{content.landline}</a></li>}
                  <li><a dir="ltr" href={`mailto:${content.email}`}>{content.email}</a></li>
                </ul>
              </div>
            </div>
            <div class="footer-end">
              <span>{t.brandName} {new Date().getFullYear()}</span>
              <nav aria-label={t.about}>
                <a href={href(lang, '/about-us')}>{t.about}</a>
                <a href={href(lang, '/faq')}>{t.faq}</a>
                <a href={href(lang, '/contact-us')}>{t.contactPage}</a>
                <a href={href(lang, '/privacy-policy')}>{t.privacy}</a>
              </nav>
              <span class="social">
                {(['facebook', 'instagram', 'linkedin', 'youtube'] as const).filter((name) => content[name]).map((name) => (
                  <a href={content[name]} rel="noopener">{name[0]!.toUpperCase() + name.slice(1)}</a>
                ))}
              </span>
            </div>
          </div>
        </footer>
        <div class="toast" role="status" data-toast data-added={t.added} data-full={t.cartFull} data-view={t.viewCart} data-cart={href(lang, '/cart')} hidden />
      </body>
    </html>
  );
}

export function SectionHead({ title, link }: { title: string; link?: { text: string; href: string } }) {
  return (
    <div class="section-head">
      <h2>{title}</h2>
      {link && <a href={link.href}><span>{link.text}</span><Icon name="back" size={18} /></a>}
    </div>
  );
}
