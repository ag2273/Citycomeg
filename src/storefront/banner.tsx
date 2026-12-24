import type { Catalogue } from '../catalogue.ts';
import { money } from '../shared/format.ts';
import { href, texts, type Lang } from '../shared/i18n.ts';
import { MAX_SLIDE_PRODUCTS } from '../shared/limits.ts';
import { whatsAppLink } from '../shared/phone.ts';
import type { Slide } from '../shared/site-content.ts';
import type { ProductSummary } from '../shared/types.ts';
import { DiscountBadge, Icon, ModelTag, Money } from '../shared/ui.tsx';

interface Context {
  lang: Lang;
  catalogue: Catalogue;
  slide: Slide;
  products: ProductSummary[];
  /** The page has one h1: the title of the first Slide. */
  Title: 'h1' | 'h2';
}

const discount = ({ price, listPrice }: ProductSummary) => 1 - price! / listPrice!;
const isDiscounted = ({ price, listPrice }: ProductSummary) => price !== null && listPrice !== null;

/** Products on offer that can be bought now, biggest discount first. */
export const offersIn = (catalogue: Catalogue): ProductSummary[] =>
  catalogue.visible.filter((product) => isDiscounted(product) && product.stock !== 0).sort((a, b) => discount(b) - discount(a));

function slideProducts({ kind, products }: Slide, catalogue: Catalogue): ProductSummary[] {
  if (kind === 'picture') return [];
  const chosen = products.flatMap((id) => catalogue.visible.find((product) => product.id === id) ?? []);
  if (chosen.length) return chosen;
  return (kind === 'offers' ? offersIn(catalogue) : catalogue.visible).filter(({ image }) => image).slice(0, MAX_SLIDE_PRODUCTS);
}

const linkOf = (slide: Slide, lang: Lang) => (slide.link.startsWith('/') ? href(lang, slide.link) : slide.link);
const nameOf = (product: ProductSummary, lang: Lang) => (lang === 'ar' && product.nameAr) || product.nameEn;
const Picture = ({ product }: { product: ProductSummary }) => (product.image ? <img src={product.image} alt="" /> : <Icon name="image" size={40} />);

export function Banner({ lang, catalogue }: { lang: Lang; catalogue: Catalogue }) {
  const { homeTitle, banner } = catalogue.content;
  const slides = banner.slides
    .filter(({ hidden }) => !hidden)
    .map((slide) => ({ slide, products: slideProducts(slide, catalogue) }))
    .filter(({ slide, products }) => slide.kind === 'picture' || products.length > 0);
  if (!slides.length) return <h1 class="hidden-text">{homeTitle[lang]}</h1>;
  return (
    <section class="banner" data-banner={banner.seconds} aria-label={texts(lang).banner}>
      <div class="slides">
        {slides.map(({ slide, products }, index) => {
          const View = { picture: PictureSlide, offers: OffersSlide, newest: NewestSlide }[slide.kind];
          return (
            <div class={`slide on-${slide.color}`} data-slide={slide.color} role="group" aria-label={slide.label[lang]} inert={index > 0}>
              <div class="wrap"><View lang={lang} catalogue={catalogue} slide={slide} products={products} Title={index === 0 ? 'h1' : 'h2'} /></div>
            </div>
          );
        })}
      </div>
      {slides.length > 1 && (
        <div class={`banner-controls on-${slides[0]!.slide.color}`} data-controls>
          <button type="button" class="banner-toggle" data-toggle data-pause={texts(lang).pauseBanner} data-play={texts(lang).playBanner} aria-label={texts(lang).pauseBanner}><Icon name="pause" size={18} /><Icon name="play" size={18} /></button>
          {slides.map(({ slide }, index) => <button type="button" class="dot" data-dot aria-label={slide.label[lang]} aria-pressed={index === 0} />)}
        </div>
      )}
    </section>
  );
}

function PictureSlide({ lang, catalogue, slide, Title }: Context) {
  const { image, mobileImage } = slide;
  return (
    <>
      <div class="slide-main">
        <div class="slide-text">
          <Title>{slide.title[lang]}</Title>
          {slide.text[lang] && <p>{slide.text[lang]}</p>}
          <div class="actions">
            <a class="button slide-button" href={linkOf(slide, lang)}>{slide.button[lang]}</a>
            <a class="button slide-button-quiet" href={whatsAppLink(catalogue.content.whatsapp)}><Icon name="whatsapp" /><span>{texts(lang).askWhatsApp}</span></a>
          </div>
        </div>
        {(image ?? mobileImage) && (
          <picture class="slide-picture">
            {mobileImage && <source media="(max-width: 860px)" srcset={mobileImage} />}
            <img src={(image ?? mobileImage)!} alt="" fetchpriority="high" />
          </picture>
        )}
      </div>
      {slide.showBrands && <BrandStrip lang={lang} catalogue={catalogue} />}
    </>
  );
}

/** Every Brand that has a Logo and something to sell, moving slowly past. The second copy closes the loop. */
function BrandStrip({ lang, catalogue }: { lang: Lang; catalogue: Catalogue }) {
  const sold = Map.groupBy(catalogue.visible, ({ brandId }) => brandId);
  const count = (id: number) => sold.get(id)?.length ?? 0;
  const brands = catalogue.brands.filter(({ id, logo }) => logo && count(id)).sort((a, b) => count(b.id) - count(a.id));
  if (!brands.length) return null;
  const row = (copy: boolean) => (
    <ul inert={copy} aria-hidden={copy}>
      {brands.map(({ id, name, logo }) => <li><a href={href(lang, `/shop?brand=${id}`)}><img src={logo!} alt={name} /></a></li>)}
    </ul>
  );
  return (
    <div class="brand-strip" dir="ltr" role="group" aria-label={texts(lang).brands}>
      <div style={`--brands: ${brands.length}`}>{row(false)}{row(true)}</div>
    </div>
  );
}

function OffersSlide({ lang, catalogue, slide, products, Title }: Context) {
  const t = texts(lang);
  return (
    <div class="slide-offers" data-offers>
      <div class="slide-text">
        <Title>{slide.title[lang]}</Title>
        {slide.text[lang] && <p>{slide.text[lang]}</p>}
      </div>
      <div class="offers">
        {products.map((product, index) => (
          <article class="offer" inert={index > 0}>
            <a class="offer-picture" href={href(lang, `/product/${product.slug}`)} tabIndex={-1} aria-hidden="true"><Picture product={product} /><DiscountBadge product={product} lang={lang} /></a>
            <div class="offer-text">
              <ModelTag>{product.model}</ModelTag>
              <h3><a href={href(lang, `/product/${product.slug}`)} dir="auto">{nameOf(product, lang)}</a></h3>
              <p class="offer-price">
                {product.price === null ? <strong>{t.priceOnRequest}</strong> : <strong><Money amount={product.price} lang={lang} /></strong>}
                {isDiscounted(product) && <s>{money(product.listPrice!)}</s>}
              </p>
              {isDiscounted(product) && <p>{t.youSave} <strong>{money(product.listPrice! - product.price!)} {t.currency}</strong></p>}
              <div class="actions">
                <button type="button" class="button slide-button" data-add={product.id} aria-label={`${t.addToCart}: ${product.model}`} disabled={product.stock === 0}>{product.stock === 0 ? t.soldOutButton : t.addToCart}</button>
                <a class="slide-link" href={linkOf(slide, lang)}>{slide.button[lang]}{slide.link === '/shop?sale=1' && ` (${catalogue.visible.filter(isDiscounted).length})`}</a>
              </div>
            </div>
          </article>
        ))}
      </div>
      {products.length > 1 && (
        <div class="offer-choices" role="group" aria-label={t.chooseOffer}>
          {products.map((product, index) => (
            <button type="button" data-offer={index} aria-pressed={index === 0} aria-label={product.model}>
              <Picture product={product} />{isDiscounted(product) && <span dir="ltr">{Math.round(discount(product) * 100)}%</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function NewestSlide({ lang, slide, products, Title }: Context) {
  const t = texts(lang);
  return (
    <div class="slide-newest">
      <div class="slide-text">
        <Title>{slide.title[lang]}</Title>
        {slide.text[lang] && <p>{slide.text[lang]}</p>}
        <a class="button slide-button" href={linkOf(slide, lang)}>{slide.button[lang]}</a>
      </div>
      <div class="newest">
        {products.map((product, index) => (
          <a href={href(lang, `/product/${product.slug}`)}>
            {index === 0 && <span class="new-badge">{t.isNew}</span>}
            <Picture product={product} />
            <ModelTag size="small">{product.model}</ModelTag>
            <span class="newest-name" dir="auto">{nameOf(product, lang)}</span>
            <strong>{product.price === null ? t.priceOnRequest : <Money amount={product.price} lang={lang} />}</strong>
          </a>
        ))}
      </div>
    </div>
  );
}
