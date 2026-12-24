import type { ProductChange } from './admin-types.ts';
import { westernDigits } from './format.ts';
import type { ProductSummary } from './types.ts';

export type Cell = string | number | boolean | Date | null | undefined;

/** Words that stand for an empty value, because a blank cell means "leave it as it is". */
export const ON_REQUEST = 'عند الطلب';
export const NO_DISCOUNT = 'بدون';
export const UNTRACKED = 'غير محددة';
export const HEADERS = ['الطراز', 'الاسم', 'السعر', 'قبل الخصم', 'الكمية'] as const;

const COLUMNS = {
  model: /^(?:رقم )?الطراز$|^model/i,
  price: /^السعر$|^price$/i,
  listPrice: /^(?:السعر )?قبل الخصم$|^list ?price$|^regular ?price$/i,
  stock: /^الكمية$|^(?:quantity|qty|stock)$/i,
};
type Column = keyof typeof COLUMNS;

export interface SheetReading {
  changes: ProductChange[];
  /** Rows whose Model is not in the shop, or is used by several Products. */
  unmatched: string[];
  /** Cells that could not be read, as "Model: value". */
  invalid: string[];
}

export const exportRow = (product: ProductSummary): (string | number)[] => [
  product.model, product.nameEn, product.price ?? ON_REQUEST, product.listPrice ?? NO_DISCOUNT, product.stock ?? UNTRACKED,
];

/** Compares a price sheet with the shop and returns only what differs. Returns null when it has no Model column. */
export function readSheet(rows: Cell[][], products: ProductSummary[]): SheetReading | null {
  const wanted = (cell: Cell) => String(cell ?? '').trim();
  const headerAt = rows.findIndex((row) => row.some((cell) => COLUMNS.model.test(wanted(cell))));
  if (headerAt < 0) return null;
  const columns = Object.fromEntries(
    Object.entries(COLUMNS).map(([name, pattern]) => [name, rows[headerAt]!.findIndex((cell) => pattern.test(wanted(cell)))]),
  ) as Record<Column, number>;

  const byModel = Map.groupBy(products, (product) => key(product.model));
  const changes = new Map<number, ProductChange>();
  const reading: SheetReading = { changes: [], unmatched: [], invalid: [] };
  for (const row of rows.slice(headerAt + 1)) {
    const model = wanted(row[columns.model]);
    if (!model) continue;
    const matches = byModel.get(key(model)) ?? [];
    if (matches.length !== 1) {
      reading.unmatched.push(model);
      continue;
    }
    const product = matches[0]!;
    const change: ProductChange = { id: product.id };
    for (const [name, clearWord] of [['price', ON_REQUEST], ['listPrice', NO_DISCOUNT], ['stock', UNTRACKED]] as const) {
      const value = columns[name] < 0 ? '' : wanted(row[columns[name]]);
      if (!value) continue;
      const number = value === clearWord ? null : readNumber(value);
      const valid = number === null || (name === 'stock' ? Number.isInteger(number) && number >= 0 : number > 0);
      if (!valid) reading.invalid.push(`${model}: ${value}`);
      else if (number !== product[name]) change[name] = number;
    }
    if (Object.keys(change).length > 1) changes.set(product.id, change);
  }
  reading.changes = [...changes.values()];
  return reading;
}

const key = (model: string) => model.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

/** "28,500 ج.م" or "٢٨٥٠٠" -> 28500. NaN when it is not one number. */
export function readNumber(text: string): number {
  const plain = westernDigits(text).replace(/ج\.?\s*م\.?|EGP|[,٬\s]/gi, '').replace('٫', '.');
  return /^\d+(?:\.\d+)?$/.test(plain) ? Number(plain) : NaN;
}
