import { describe, expect, it } from 'vitest';
import { exportRow, HEADERS, readSheet } from '../../src/shared/spreadsheet.ts';
import type { ProductSummary } from '../../src/shared/types.ts';

const product = (id: number, model: string, price: number | null, listPrice: number | null, stock: number | null) =>
  ({ id, model, nameEn: model, price, listPrice, stock }) as ProductSummary;
const PRODUCTS = [product(1, 'DGS-F1024', 4999, null, 15), product(2, 'TL-SG3452P', 28500, 30000, 1), product(3, 'FS6622', null, null, null), product(4, 'Twin', 1, null, 1), product(5, 'TWIN', 1, null, 1)];

describe('price sheet', () => {
  it('changes nothing when an exported sheet comes back untouched', () => {
    expect(readSheet([[...HEADERS], ...PRODUCTS.map(exportRow)], PRODUCTS)).toEqual({ changes: [], unmatched: [], invalid: [] });
  });

  it('reads new values, leaves blank cells alone and understands the words for empty', () => {
    const rows = [
      ['قائمة أسعار ديسمبر'],
      ['الطراز', 'الاسم', 'السعر', 'قبل الخصم', 'الكمية'],
      ['dgs f1024', '', '٥٬٢٥٠ ج.م', null, null],
      ['TL-SG3452P', '', null, 'بدون', 0],
      ['FS6622', '', 'عند الطلب', null, 4],
    ];
    expect(readSheet(rows, PRODUCTS)!.changes).toEqual([{ id: 1, price: 5250 }, { id: 2, listPrice: null, stock: 0 }, { id: 3, stock: 4 }]);
  });

  it('tells Products with the same Model apart by their number', () => {
    expect(readSheet([['الطراز', 'السعر', 'رقم المنتج'], ['Twin', 20, 5]], PRODUCTS)!.changes).toEqual([{ id: 5, price: 20 }]);
  });

  it('reports what it could not match or read instead of guessing', () => {
    expect(readSheet([['Model', 'Price', 'Qty'], ['UNKNOWN', 5, 1], ['twin', 5, 1], ['DGS-F1024', '10-20', 1.5]], PRODUCTS)).toEqual({
      changes: [], unmatched: ['UNKNOWN', 'twin'], invalid: ['DGS-F1024: 10-20', 'DGS-F1024: 1.5'],
    });
  });

  it('refuses a sheet without a Model column', () => expect(readSheet([['a', 'b']], PRODUCTS)).toBeNull());
});
