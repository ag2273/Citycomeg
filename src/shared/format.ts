/** 28500 -> "28,500" */
export const money = (amount: number): string => amount.toLocaleString('en-US', { maximumFractionDigits: 2 });

export const discountPercent = (price: number, listPrice: number): number => Math.round((1 - price / listPrice) * 100);

/** Turns Arabic-Indic and Persian digits into 0-9. */
export const westernDigits = (text: string): string =>
  text.replace(/[٠-٩۰-۹]/g, (digit) => String((digit.codePointAt(0)! - (digit >= '۰' ? 0x6f0 : 0x660))));

/** "28,500 ج.م" or "٢٨٥٠٠" -> 28500. NaN when it is not one number. */
export function readNumber(text: string): number {
  const plain = westernDigits(text).replace(/ج\.?\s*م\.?|EGP|[,٬\s]/gi, '').replace('٫', '.');
  return /^\d+(?:\.\d+)?$/.test(plain) ? Number(plain) : NaN;
}
