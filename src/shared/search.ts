import { westernDigits } from './format.ts';
import type { ProductSummary } from './types.ts';

/** Lower case, with the Arabic letters people type interchangeably made equal. */
const plain = (text: string): string =>
  westernDigits(text)
    .toLowerCase()
    .replace(/[\u064b-\u0652\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي');

const compact = (text: string): string => plain(text).replace(/[^\p{L}\p{N}]/gu, '');

type Searchable = Pick<ProductSummary, 'model' | 'nameAr' | 'nameEn'>;

/** Preparing the text costs far more than searching it, so it is kept for as long as the Product object lives. */
const prepared = new WeakMap<Searchable, { model: string; text: string; textCompact: string }>();
function searchable<T extends Searchable>(product: T, extra?: (product: T) => string) {
  let entry = prepared.get(product);
  if (!entry) {
    const text = plain(`${product.nameAr ?? ''} ${product.nameEn} ${extra?.(product) ?? ''}`);
    prepared.set(product, (entry = { model: compact(product.model), text, textCompact: compact(text) }));
  }
  return entry;
}

/**
 * Finds Products by Model or name. Dashes, spaces and letter case are ignored, so "dgs f1024" finds DGS-F1024.
 * Best Model matches come first; otherwise the given order is kept.
 */
export function searchProducts<T extends Searchable>(products: T[], query: string, extra?: (product: T) => string): T[] {
  const whole = compact(query);
  if (!whole) return products;
  const words = plain(query).split(/\s+/).map(compact).filter(Boolean);
  const ranked: { product: T; rank: number }[] = [];
  for (const product of products) {
    const { model, text, textCompact } = searchable(product, extra);
    let rank: number;
    if (model === whole) rank = 0;
    else if (model.startsWith(whole)) rank = 1;
    else if (model.includes(whole)) rank = 2;
    else {
      if (!words.every((word) => model.includes(word) || text.includes(word) || (word.length > 3 && textCompact.includes(word)))) continue;
      rank = 3;
    }
    ranked.push({ product, rank });
  }
  return ranked.sort((a, b) => a.rank - b.rank).map(({ product }) => product);
}
