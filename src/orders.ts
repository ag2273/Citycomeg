import { writeCatalogue, type Catalogue } from './catalogue.ts';
import { internationalPhone } from './shared/phone.ts';
import type { Order, OrderLine, OrderStatus, OrderSummary } from './shared/types.ts';
import { amount, HttpError, integer, list, object, text } from './validate.ts';

const MAX_KINDS = 60;
const MAX_QUANTITY = 9999;

/** Records a copy of what a Visitor sent on WhatsApp. Models and prices come from the catalogue, never from the browser. */
export async function recordOrder(db: D1Database, catalogue: Catalogue, body: unknown): Promise<void> {
  const input = object(body);
  const name = text(input.name, 'الاسم', { max: 100, required: true });
  const phone = text(input.phone, 'رقم الهاتف', { max: 30, required: true });
  if (!internationalPhone(phone)) throw new HttpError(400, 'رقم الهاتف غير صحيح');
  const note = text(input.note ?? '', 'الملاحظات', { max: 1000 });
  if (!Array.isArray(input.items) || !input.items.length || input.items.length > MAX_KINDS) throw new HttpError(400, 'السلة غير صالحة');

  const quantities = new Map<number, number>();
  for (const item of input.items.map(object)) {
    const id = integer(item.id, 'المنتج', { min: 1 });
    quantities.set(id, (quantities.get(id) ?? 0) + integer(item.quantity, 'الكمية', { min: 1, max: MAX_QUANTITY }));
  }
  const lines = [...quantities].flatMap(([id, quantity]) => {
    const product = catalogue.visible.find((candidate) => candidate.id === id);
    return product ? [{ product, quantity }] : [];
  });
  if (!lines.length) throw new HttpError(400, 'السلة غير صالحة');

  await db.batch([
    db.prepare('INSERT INTO orders (customer_name, phone, note, created_at) VALUES (?, ?, ?, ?)').bind(name, phone, note, new Date().toISOString()),
    // Within this transaction the new Order has the highest id. One statement for all lines, because the free plan caps statements per request.
    db
      .prepare(`INSERT INTO order_lines (order_id, position, product_id, model, image, quantity, price)
        SELECT (SELECT max(id) FROM orders), key, value ->> 'id', value ->> 'model', value ->> 'image', value ->> 'quantity', value ->> 'price' FROM json_each(?)`)
      .bind(JSON.stringify(lines.map(({ product: { id, model, image, price }, quantity }) => ({ id, model, image, quantity, price })))),
  ]);
}

const ORDER_COLUMNS = `orders.id, customer_name AS customerName, phone, status, created_at AS createdAt,
  (SELECT coalesce(sum(price * quantity), 0) FROM order_lines WHERE order_id = orders.id) AS provisionalTotal`;
export const ORDERS_PER_PAGE = 50;

export async function listOrders(db: D1Database, status: OrderStatus | null, page: number) {
  const [orders, counts] = await db.batch([
    db
      .prepare(`SELECT ${ORDER_COLUMNS} FROM orders WHERE ?1 IS NULL OR status = ?1 ORDER BY id DESC LIMIT ?2 OFFSET ?3`)
      .bind(status, ORDERS_PER_PAGE, (page - 1) * ORDERS_PER_PAGE),
    db.prepare('SELECT status, count(*) AS count FROM orders GROUP BY status'),
  ]);
  const byStatus = Object.fromEntries((counts!.results as { status: OrderStatus; count: number }[]).map((row) => [row.status, row.count]));
  return { orders: orders!.results as OrderSummary[], counts: byStatus as Partial<Record<OrderStatus, number>> };
}

export async function loadOrder(db: D1Database, id: number): Promise<Order> {
  const [orders, lines] = await db.batch([
    db.prepare(`SELECT ${ORDER_COLUMNS}, note FROM orders WHERE id = ?`).bind(id),
    db.prepare('SELECT position, product_id AS productId, model, image, quantity, price FROM order_lines WHERE order_id = ? ORDER BY position').bind(id),
  ]);
  const order = orders!.results[0] as Omit<Order, 'lines'> | undefined;
  if (!order) throw new HttpError(404, 'لم نجد هذا الطلب');
  return { ...order, lines: lines!.results as OrderLine[] };
}

/** Fills in what the shop quoted for lines that were Price on Request, or corrects a price. */
export async function quoteOrder(db: D1Database, id: number, body: unknown): Promise<Order> {
  const prices = list(object(body).prices, 'الأسعار', MAX_KINDS, (item) => {
    const line = object(item);
    return { position: integer(line.position, 'السطر'), price: amount(line.price, 'السعر') };
  });
  const order = await loadOrder(db, id);
  if (order.status === 'delivered' || order.status === 'cancelled') throw new HttpError(409, 'لا يمكن تعديل أسعار طلب منتهٍ');
  await db
    .prepare(`UPDATE order_lines SET price = quoted.value ->> 'price' FROM json_each(?) AS quoted
      WHERE order_id = ? AND position = quoted.value ->> 'position'`)
    .bind(JSON.stringify(prices), id)
    .run();
  return loadOrder(db, id);
}

/** Moves an Order forward. Confirming takes stock once; cancelling a Confirmed Order gives back exactly what was taken. */
export async function moveOrder(db: D1Database, id: number, status: unknown): Promise<Order> {
  const statusIs = (...allowed: OrderStatus[]) => `(SELECT status FROM orders WHERE id = ?1) IN (${allowed.map((value) => `'${value}'`).join()})`;
  const setStatus = (from: string) => db.prepare(`UPDATE orders SET status = ?2 WHERE id = ?1 AND ${from}`).bind(id, status);
  let results: D1Result[];
  // Each statement checks the status itself, so two Admins pressing at once cannot take stock twice.
  if (status === 'confirmed') {
    results = await writeCatalogue(db, [
      db
        .prepare(`UPDATE order_lines SET stock_taken = min(quantity, products.stock) FROM products
          WHERE order_id = ?1 AND products.id = product_id AND products.stock IS NOT NULL AND ${statusIs('new')}`)
        .bind(id),
      db
        .prepare(`UPDATE products SET stock = stock - line.stock_taken FROM order_lines AS line
          WHERE line.order_id = ?1 AND line.product_id = products.id AND products.stock IS NOT NULL AND ${statusIs('new')}`)
        .bind(id),
      setStatus(statusIs('new')),
    ]);
  } else if (status === 'cancelled') {
    results = await writeCatalogue(db, [
      db
        .prepare(`UPDATE products SET stock = stock + line.stock_taken FROM order_lines AS line
          WHERE line.order_id = ?1 AND line.product_id = products.id AND products.stock IS NOT NULL AND ${statusIs('new', 'confirmed')}`)
        .bind(id),
      db.prepare(`UPDATE order_lines SET stock_taken = 0 WHERE order_id = ?1 AND ${statusIs('new', 'confirmed')}`).bind(id),
      setStatus(statusIs('new', 'confirmed')),
    ]);
  } else if (status === 'delivered') {
    results = [await setStatus(statusIs('confirmed')).run()];
  } else {
    throw new HttpError(400, 'حالة غير معروفة');
  }
  const order = await loadOrder(db, id);
  const moved = results[status === 'delivered' ? 0 : 2]!.meta.changes > 0;
  if (!moved) throw new HttpError(409, 'تغيرت حالة الطلب، حدّث الصفحة ثم أعد المحاولة');
  return order;
}
