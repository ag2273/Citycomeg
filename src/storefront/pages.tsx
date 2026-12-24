import { brandName, browse, PORT_RANGES, relatedProducts, visibleCategories, writeChoices, type Choices } from '../browse.ts';
import assets from '../generated/assets.json';
import { cleanHtml, htmlToText } from '../shared/clean-html.ts';
import { money } from '../shared/format.ts';
import { href, MANAGEMENT_NAMES, texts } from '../shared/i18n.ts';
import { whatsAppLink } from '../shared/phone.ts';
import { specLabel } from '../shared/spec-labels.ts';
import type { Category, Product, ProductSummary } from '../shared/types.ts';
import { DiscountBadge, Icon, ModelTag, Price, ProductCard } from '../shared/ui.tsx';
import { Layout, SectionHead, type PageContext } from './layout.tsx';

const categoryName = (category: Category, lang: PageContext['lang']) => (lang === 'ar' ? category.nameAr : category.nameEn);

function CategoryTiles({ page, limit }: { page: PageContext; limit?: number }) {
  return (
    <div class="grid">
      {visibleCategories(page.catalogue).slice(0, limit).map((category) => (
        <a class="tile" href={href(page.lang, `/product-category/${category.slug}`)}>
          {category.image && <img src={category.image} alt="" loading="lazy" />}
          <span class="tile-text"><strong>{categoryName(category, page.lang)}</strong><span>{texts(page.lang).productCount(category.count)}</span></span>
        </a>
      ))}
    </div>
  );
}

const ProductGrid = ({ products, lang }: { products: ProductSummary[]; lang: PageContext['lang'] }) => (
  <div class="grid">{products.map((product) => <ProductCard product={product} lang={lang} />)}</div>
);

export function HomePage(page: PageContext) {
  const { lang, catalogue } = page;
  const { content, visible } = catalogue;
  const t = texts(lang);
  const showcase = content.showcase.flatMap((id) => visible.find((product) => product.id === id) ?? []);
  const saving = (product: ProductSummary) => 1 - product.price! / product.listPrice!;
  const offers = visible
    .filter((product) => product.price !== null && product.listPrice !== null && product.stock !== 0)
    .sort((a, b) => saving(b) - saving(a))
    .slice(0, 8);
  const featured = visible.filter((product) => product.featured).slice(0, 4);
  const brands = browse(catalogue, NO_CHOICES).options.brands;
  return (
    <Layout {...page} title={`${t.brandName} | ${content.homeTitle[lang]}`} description={content.homeText[lang]}>
      <section class="hero">
        <div class="wrap">
          <div class="hero-text">
            <h1>{content.homeTitle[lang]}</h1>
            <p>{content.homeText[lang]}</p>
            <div class="actions">
              <a class="button button-yellow" href={href(lang, '/shop')}>{t.browse}</a>
              <a class="button button-outline" href={whatsAppLink(content.whatsapp)}><Icon name="whatsapp" /><span>{t.askWhatsApp}</span></a>
            </div>
          </div>
          {showcase.length > 0 && (
            <div class="rack" dir="ltr">
              <div class="rail" aria-hidden="true" />
              <div class="rack-units">
                {showcase.map((product) => (
                  <a href={href(lang, `/product/${product.slug}`)}>
                    {product.image && <img src={product.image} alt="" />}
                    <span class="rack-label">
                      <ModelTag size="small">{product.model}</ModelTag>
                      <span dir={lang === 'ar' ? 'rtl' : 'ltr'}>{product.price === null ? t.priceOnRequest : `${money(product.price)} ${t.currency}`}</span>
                    </span>
                  </a>
                ))}
              </div>
              <div class="rail" aria-hidden="true" />
            </div>
          )}
        </div>
      </section>
      <section class="wrap section">
        <SectionHead title={t.categories} link={{ text: t.allCategories, href: href(lang, '/categories') }} />
        <CategoryTiles page={page} limit={8} />
      </section>
      {offers.length > 0 && (
        <section class="wrap section">
          <SectionHead title={t.offers} link={{ text: t.allOffers, href: href(lang, '/shop?sale=1') }} />
          <ProductGrid products={offers} lang={lang} />
        </section>
      )}
      <section class="steps">
        <div class="wrap">
          <h2>{t.howTitle}</h2>
          <ol>{t.how.map(([title, text]) => <li><h3>{title}</h3><p>{text}</p></li>)}</ol>
        </div>
      </section>
      {featured.length > 0 && (
        <section class="wrap section">
          <SectionHead title={t.forBusiness} />
          <ProductGrid products={featured} lang={lang} />
        </section>
      )}
      <section class="wrap section">
        <SectionHead title={t.brands} />
        <div class="brands">{brands.map((brand) => <a dir="ltr" href={href(lang, `/shop?brand=${brand.id}`)}>{brand.name}</a>)}</div>
      </section>
    </Layout>
  );
}

const NO_CHOICES: Choices = {
  query: '', brands: [], ports: [], poe: false, management: [], min: null, max: null, available: false, onSale: false, sort: 'new', page: 1,
};

export function CategoriesPage(page: PageContext) {
  const t = texts(page.lang);
  return (
    <Layout {...page} title={`${t.allCategories} | ${t.brandName}`}>
      <div class="wrap page">
        <h1>{t.allCategories}</h1>
        <CategoryTiles page={page} />
      </div>
    </Layout>
  );
}

export function ListingPage({ choices, category, ...page }: PageContext & { choices: Choices; category?: Category }) {
  const { lang, catalogue } = page;
  const t = texts(lang);
  const listing = browse(catalogue, choices, category);
  const { options } = listing;
  const base = href(lang, category ? `/product-category/${category.slug}` : '/shop');
  const title = category ? categoryName(category, lang) : choices.query ? t.resultsFor(choices.query) : choices.onSale ? t.offers : t.allProducts;
  const filtered = writeChoices({ ...choices, query: '', sort: 'new', page: 1 }) !== '';
  const pageLink = (number: number) => base + writeChoices({ ...choices, page: number });
  const check = (name: string, value: string | number, label: string, count: number, checked: boolean) => (
    <label class="check"><input type="checkbox" name={name} value={value} checked={checked} /><span>{label}</span><small>{count}</small></label>
  );
  return (
    <Layout {...page} title={`${title} | ${t.brandName}`} unlisted={choices.query !== '' || filtered}
      description={category && `${title}: ${t.productCount(listing.total)}. ${t.tagline}`} image={category?.image}>
      <div class="wrap page">
        <Breadcrumb page={page} last={title} />
        <div class="listing-head">
          <div><h1>{title}</h1><p>{t.productCount(listing.total)}</p></div>
          <div class="listing-tools">
            <button type="button" class="button button-light filter-button" aria-expanded="false" aria-controls="filters" data-filter><Icon name="filter" /><span>{t.filter}</span></button>
            <label class="sort"><span>{t.sort}</span>
              <select name="sort" form="filters" data-submit>
                {(['new', 'price-asc', 'price-desc'] as const).map((sort) => <option value={sort} selected={sort === choices.sort}>{t.sorts[sort]}</option>)}
              </select>
            </label>
          </div>
        </div>
        <div class="listing">
          <form id="filters" class="filters" action={base}>
            {choices.query && <input type="hidden" name="q" value={choices.query} />}
            {options.brands.length > 1 && (
              <fieldset><legend>{t.brand}</legend>
                <div class="checks" dir="auto">{options.brands.map((brand) => check('brand', brand.id, brand.name, brand.count, choices.brands.includes(brand.id)))}</div>
              </fieldset>
            )}
            {options.ports.length > 1 && (
              <fieldset><legend>{t.ports}</legend>
                {PORT_RANGES.flatMap((range) => {
                  const option = options.ports.find((item) => item.range === range);
                  return option ? [check('ports', range, t.portRanges[range], option.count, choices.ports.includes(range))] : [];
                })}
              </fieldset>
            )}
            {(options.management.length > 1 || options.poe > 0) && (
              <fieldset><legend>{t.management}</legend>
                {options.management.map(({ value, count }) => check('management', value, MANAGEMENT_NAMES[value], count, choices.management.includes(value)))}
                {options.poe > 0 && check('poe', 1, t.poe, options.poe, choices.poe)}
              </fieldset>
            )}
            <fieldset><legend>{t.price}</legend>
              <div class="price-range">
                <input type="text" inputmode="numeric" name="min" value={choices.min ?? ''} placeholder={t.from} aria-label={`${t.price}: ${t.from}`} />
                <input type="text" inputmode="numeric" name="max" value={choices.max ?? ''} placeholder={t.to} aria-label={`${t.price}: ${t.to}`} />
              </div>
            </fieldset>
            <fieldset><legend>{t.availability}</legend>
              {check('available', 1, t.inStockOnly, options.available, choices.available)}
              {options.onSale > 0 && check('sale', 1, t.onSaleOnly, options.onSale, choices.onSale)}
            </fieldset>
            <button type="submit" class="button button-blue">{t.apply}</button>
            {filtered && <a class="clear" href={base + writeChoices({ ...NO_CHOICES, query: choices.query })}>{t.clear}</a>}
          </form>
          <div class="results">
            {listing.products.length ? (
              <ProductGrid products={listing.products} lang={lang} />
            ) : (
              <div class="empty"><h2>{t.nothingFound}</h2><p>{t.nothingFoundHint}</p></div>
            )}
            {listing.pageCount > 1 && (
              <nav class="pagination" aria-label={t.pages}>
                {listing.page > 1 && <a href={pageLink(listing.page - 1)} rel="prev">{t.previous}</a>}
                {pageNumbers(listing.page, listing.pageCount).map((number) =>
                  number === null ? <span>…</span> : <a href={pageLink(number)} aria-current={number === listing.page ? 'page' : undefined}>{number}</a>,
                )}
                {listing.page < listing.pageCount && <a href={pageLink(listing.page + 1)} rel="next">{t.next}</a>}
              </nav>
            )}
            <aside class="help">
              <div><h2>{t.notSure}</h2><p>{t.notSureText}</p></div>
              <a class="button button-yellow" href={whatsAppLink(catalogue.content.whatsapp)}><Icon name="whatsapp" /><span>{t.askWhatsApp}</span></a>
            </aside>
          </div>
        </div>
      </div>
    </Layout>
  );
}

/** 1 … 4 5 6 … 9, with null for each gap. */
function pageNumbers(current: number, last: number): (number | null)[] {
  const shown = [...new Set([1, current - 1, current, current + 1, last])].filter((number) => number >= 1 && number <= last).sort((a, b) => a - b);
  return shown.flatMap((number, index) => (index > 0 && number - shown[index - 1]! > 1 ? [null, number] : [number]));
}

function Breadcrumb({ page, category, last }: { page: PageContext; category?: Category; last: string }) {
  const t = texts(page.lang);
  return (
    <nav class="breadcrumb" aria-label={t.breadcrumb}>
      <a href={href(page.lang, '/')}>{t.home}</a> / {category && <><a href={href(page.lang, `/product-category/${category.slug}`)}>{categoryName(category, page.lang)}</a> / </>}<bdi>{last}</bdi>
    </nav>
  );
}

/** Characters of HTML that fill about one screen. */
const LONG_DESCRIPTION = 1800;

export function ProductPage({ product, ...page }: PageContext & { product: Product }) {
  const { lang, catalogue, origin } = page;
  const t = texts(lang);
  const address = origin + href(lang, `/product/${product.slug}`);
  const name = (lang === 'ar' && product.nameAr) || product.nameEn;
  const category = visibleCategories(catalogue).find(({ id }) => product.categoryIds.includes(id));
  const soldOut = product.stock === 0;
  const low = product.stock !== null && !soldOut && product.stock <= product.lowStockAt;
  const related = relatedProducts(catalogue, product);
  const brand = brandName(catalogue, product);
  const description = htmlToText(product.description).slice(0, 200);
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.nameEn,
    mpn: product.model,
    image: product.images.map((image) => origin + encodeURI(image)),
    description: description || product.nameEn,
    ...(brand && { brand: { '@type': 'Brand', name: brand } }),
    ...(product.price !== null && {
      offers: {
        '@type': 'Offer', url: address, priceCurrency: 'EGP', price: product.price,
        availability: `https://schema.org/${soldOut ? 'OutOfStock' : 'InStock'}`,
      },
    }),
  };
  return (
    <Layout {...page} title={`${product.model} | ${name}`} description={description || name} image={product.image} data={data}>
      <div class="wrap page">
        <Breadcrumb page={page} category={category} last={product.model} />
        <div class="product">
          <div class="gallery">
            <div class="gallery-main">
              {product.images[0] ? <img src={product.images[0]} alt={name} data-main-image /> : <Icon name="image" size={64} />}
              <DiscountBadge product={product} lang={lang} />
            </div>
            {product.images.length > 1 && (
              <div class="thumbs">
                {product.images.map((image, index) => (
                  <button type="button" data-image={image} aria-label={`${t.image} ${index + 1}`} aria-pressed={index === 0}><img src={image} alt="" loading="lazy" /></button>
                ))}
              </div>
            )}
          </div>
          <div class="product-info">
            <ModelTag size="large">{product.model}</ModelTag>
            <h1 dir="auto">{name}</h1>
            {name !== product.nameEn && <p dir="ltr" class="other-name">{product.nameEn}</p>}
            <div class="product-price">
              <Price product={product} lang={lang} />
              {soldOut ? <span class="stock stock-out">{t.soldOut}</span> : (
                <span class={`stock ${low ? 'stock-low' : ''}`}><Icon name="check" /><span>{low ? t.onlyLeft(product.stock!) : t.available}</span></span>
              )}
            </div>
            <p class="notice">{catalogue.content.priceNotice[lang]}</p>
            <div class="buy" data-buy>
              {!soldOut && (
                <div class="stepper">
                  <button type="button" data-step="1" aria-label={t.increase}><Icon name="plus" /></button>
                  <output data-quantity aria-label={t.quantity}>1</output>
                  <button type="button" data-step="-1" aria-label={t.decrease}><Icon name="minus" /></button>
                </div>
              )}
              <button type="button" class="button button-blue" data-add={product.id} disabled={soldOut}>
                {!soldOut && <Icon name="cart" />}<span>{soldOut ? t.soldOutButton : product.price === null ? t.addAndAsk : t.addToCart}</span>
              </button>
            </div>
            <a class="ask" href={whatsAppLink(catalogue.content.whatsapp, t.askMessage(product.model, address))}><Icon name="whatsapp" /><span>{t.askAboutProduct}</span></a>
          </div>
        </div>
        {(product.specs.length > 0 || product.description) && (
          <div class="product-details">
            {product.specs.length > 0 && (
              <section>
                <h2>{t.specs}</h2>
                <table class="specs"><tbody>{product.specs.map((spec) => <tr><th scope="row">{specLabel(spec.label, lang)}</th><td><bdi>{spec.value}</bdi></td></tr>)}</tbody></table>
              </section>
            )}
            {product.description && (
              <section>
                <h2>{t.details}</h2>
                <div class={`prose ${product.description.length > LONG_DESCRIPTION ? 'clipped' : ''}`} dir="auto" id="description" dangerouslySetInnerHTML={{ __html: cleanHtml(product.description) }} />
                {product.description.length > LONG_DESCRIPTION && <button type="button" class="button button-light" data-expand="description">{t.showAll}</button>}
              </section>
            )}
          </div>
        )}
        {related.length > 0 && <section class="related"><h2>{t.related}</h2><ProductGrid products={related} lang={lang} /></section>}
      </div>
    </Layout>
  );
}

export function CartPage(page: PageContext) {
  const t = texts(page.lang);
  return (
    <Layout {...page} title={`${t.cartTitle} | ${t.brandName}`} unlisted>
      <div class="wrap page" id="cart" data-whatsapp={page.catalogue.content.whatsapp}><h1>{t.cartTitle}</h1><p>{t.cartLoading}</p></div>
      <script type="module" src={assets.cart} />
    </Layout>
  );
}

export interface TextPageContent {
  slug: string;
  title: string;
  body: string;
}

export function TextPage({ text, ...page }: PageContext & { text: TextPageContent }) {
  const { lang, catalogue: { content } } = page;
  const t = texts(lang);
  return (
    <Layout {...page} title={`${text.title} | ${t.brandName}`} description={htmlToText(text.body).slice(0, 160)}>
      <div class="wrap page">
        <Breadcrumb page={page} last={text.title} />
        <h1>{text.title}</h1>
        <div class="prose text-page" dangerouslySetInnerHTML={{ __html: cleanHtml(text.body) }} />
        {text.slug === 'contact-us' && (
          <dl class="contact">
            <div><dt>{t.whatsapp}</dt><dd><a dir="ltr" href={whatsAppLink(content.whatsapp)}>{content.whatsapp}</a></dd></div>
            <div><dt>{t.phone}</dt><dd>{[content.mobile, content.landline].filter(Boolean).map((phone) => <a dir="ltr" href={`tel:${phone.replace(/\s/g, '')}`}>{phone}</a>)}</dd></div>
            <div><dt>{t.email}</dt><dd><a dir="ltr" href={`mailto:${content.email}`}>{content.email}</a></dd></div>
            <div><dt>{t.hours}</dt><dd>{content.hours[lang]}</dd></div>
            <div><dt>{t.office}</dt><dd>{content.office[lang]}</dd></div>
            <div><dt>{t.showroom}</dt><dd>{content.showroom[lang]}</dd></div>
          </dl>
        )}
      </div>
    </Layout>
  );
}

export function NotFoundPage(page: PageContext) {
  const t = texts(page.lang);
  return (
    <Layout {...page} title={`${t.notFoundTitle} | ${t.brandName}`} unlisted>
      <div class="wrap page not-found">
        <h1>{t.notFoundTitle}</h1>
        <p>{t.notFoundText}</p>
        <div class="actions"><a class="button button-blue" href={href(page.lang, '/shop')}>{t.browse}</a><a class="button button-light" href={href(page.lang, '/categories')}>{t.allCategories}</a></div>
      </div>
    </Layout>
  );
}
