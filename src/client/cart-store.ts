import { MAX_CART_LINES, MAX_QUANTITY } from '../shared/limits.ts';

/** The Cart lives in this browser only, so it survives closing the page and needs no account. */
export interface CartItem {
  id: number;
  quantity: number;
}

const KEY = 'citycom-cart';

export function readCart(): CartItem[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    if (!Array.isArray(stored)) return [];
    return stored.filter((item): item is CartItem => Number.isInteger(item?.id) && Number.isInteger(item?.quantity) && item.quantity > 0);
  } catch {
    return [];
  }
}

function writeCart(items: CartItem[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    // Private windows may refuse storage. The page still works until it is closed.
  }
  showCount(items);
}

/** Returns false when the Cart cannot hold another Product. */
export function addToCart(id: number, quantity: number): boolean {
  const items = readCart();
  const existing = items.find((item) => item.id === id);
  if (existing) existing.quantity = Math.min(existing.quantity + quantity, MAX_QUANTITY);
  else if (items.length < MAX_CART_LINES) items.push({ id, quantity });
  else return false;
  writeCart(items);
  return true;
}

export function setQuantity(id: number, quantity: number): void {
  writeCart(
    readCart().flatMap((item) => (item.id !== id ? [item] : quantity > 0 ? [{ id, quantity: Math.min(quantity, MAX_QUANTITY) }] : [])),
  );
}

export const emptyCart = (): void => writeCart([]);

export function showCount(items = readCart()): void {
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  for (const badge of document.querySelectorAll<HTMLElement>('[data-cart-count]')) {
    badge.textContent = String(count);
    badge.hidden = count === 0;
  }
}
