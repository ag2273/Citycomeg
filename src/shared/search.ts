import type { ProductSummary } from './types.ts';

/** Lower case, with the Arabic letters people type interchangeably made equal. */
const plain = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[\u064b-\u0652\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي');

const compact = (text: string): string => plain(text).replace(/[^\p{L}\p{N}]/gu, '');

/**
 * Finds Products by Model or name. Dashes, spaces and letter case are ignored, so "dgs f1024" finds DGS-F1024.
 * Best Model matches come first; otherwise the given order is kept.
 */
export function searchProducts<T extends Pick<ProductSummary, 'model' | 'nameAr' | 'nameEn'>>(products: T[], query: string, extra?: (product: T) => string): T[] {
  const whole = compact(query);
  if (!whole) return products;
  const words = plain(query).split(/\s+/).map(compact).filter(Boolean);
  const ranked: { product: T; rank: number }[] = [];
  for (const product of products) {
    const model = compact(product.model);
    let rank: number;
    if (model === whole) rank = 0;
    else if (model.startsWith(whole)) rank = 1;
    else if (model.includes(whole)) rank = 2;
    else {
      const text = plain(`${product.nameAr ?? ''} ${product.nameEn} ${extra?.(product) ?? ''}`);
      const textCompact = compact(text);
      if (!words.every((word) => model.includes(word) || text.includes(word) || (word.length > 3 && textCompact.includes(word)))) continue;
      rank = 3;
    }
    ranked.push({ product, rank });
  }
  return ranked.sort((a, b) => a.rank - b.rank).map(({ product }) => product);
}
