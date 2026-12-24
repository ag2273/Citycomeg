import type { ComponentChildren } from 'preact';
import { discountPercent, money } from './format.ts';
import { href, texts, type Lang } from './i18n.ts';
import { isLowStock, type ProductSummary } from './types.ts';

const ICONS = {
  search: 'M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm2 9-4-4',
  cart: 'M3 4h2l2.4 11h10.2L20 7.5H6M9 18.2a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6Zm7 0a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6Z',
  menu: 'M4 7h16M4 12h16M4 17h16',
  back: 'm14 6-6 6 6 6',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  check: 'm5 12.5 4.5 4.5L19 7.5',
  close: 'm6 6 12 12M18 6 6 18',
  trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13',
  whatsapp: 'm4 20 1.3-4A8 8 0 1 1 8.3 19L4 20ZM9 8.5c-.4 3.5 3 6.9 6.5 6.5l.5-1.8-2-1-1 .8a5 5 0 0 1-2-2l.8-1-1-2L9 8.5Z',
  box: 'm4 8 8-4 8 4v8l-8 4-8-4V8Zm0 0 8 4 8-4M12 12v8',
  list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  home: 'm4 11 8-7 8 7v9h-6v-6h-4v6H4v-9Z',
  external: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4',
  up: 'm6 15 6-6 6 6',
  down: 'm6 9 6 6 6-6',
  pause: 'M9 6v12M15 6v12',
  play: 'm8 5 11 7-11 7V5Z',
  filter: 'M4 7h16M7 12h10M10 17h4',
  exit: 'M10 4H4v16h6M9 12h11M16 8l4 4-4 4',
} as const;
export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg class="icon" aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
      <path d={ICONS[name]} />
    </svg>
  );
}

/** The yellow rack label that carries a Model everywhere on the site. */
export function ModelTag({ children, size }: { children: ComponentChildren; size?: 'small' | 'large' }) {
  return <span dir="ltr" class={`model ${size ? `model-${size}` : ''}`}>{children}</span>;
}

export function Money({ amount, lang }: { amount: number; lang: Lang }) {
  return <>{money(amount)} <small>{texts(lang).currency}</small></>;
}

export function Price({ product, lang }: { product: Pick<ProductSummary, 'price' | 'listPrice'>; lang: Lang }) {
  if (product.price === null) return <p class="price price-ask">{texts(lang).priceOnRequest}</p>;
  return (
    <p class="price">
      <strong><Money amount={product.price} lang={lang} /></strong>
      {product.listPrice !== null && <s>{money(product.listPrice)}</s>}
    </p>
  );
}

export function DiscountBadge({ product, lang }: { product: Pick<ProductSummary, 'price' | 'listPrice'>; lang: Lang }) {
  if (product.price === null || product.listPrice === null) return null;
  const percent = discountPercent(product.price, product.listPrice);
  return percent >= 1 ? <span class="badge">{texts(lang).discount} <bdi dir="ltr">{percent}%</bdi></span> : null;
}

export function ProductCard({ product, lang }: { product: ProductSummary; lang: Lang }) {
  const t = texts(lang);
  const soldOut = product.stock === 0;
  const low = isLowStock(product);
  return (
    <article class="card">
      <a class="card-link" href={href(lang, `/product/${product.slug}`)}>
        <span class="card-image">
          {product.image ? <img src={product.image} alt="" loading="lazy" decoding="async" /> : <Icon name="image" size={40} />}
        </span>
        <h3><ModelTag>{product.model}</ModelTag></h3>
        <p class="card-name" dir="ltr">{product.nameEn}</p>
      </a>
      <DiscountBadge product={product} lang={lang} />
      <div class="card-buy">
        <Price product={product} lang={lang} />
        {low && <p class="low">{t.onlyLeft(product.stock!)}</p>}
        <button type="button" class="button button-light" data-add={product.id} aria-label={`${soldOut ? t.soldOutButton : t.addToCart}: ${product.model}`} disabled={soldOut}>
          {!soldOut && <Icon name="plus" />}
          <span>{soldOut ? t.soldOutButton : product.price === null ? t.addAndAsk : t.addToCart}</span>
        </button>
      </div>
    </article>
  );
}
