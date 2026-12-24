import { Hono } from 'hono';
import { loadCatalogue } from './catalogue.ts';
import type { Env } from './env.ts';
import { recordOrder } from './orders.ts';
import { HttpError } from './validate.ts';

/** The public API behind the Cart page. */
export const api = new Hono<{ Bindings: Env }>();

api.get('/products', async (c) => {
  const ids = (c.req.query('ids') ?? '').split(',').map(Number).filter(Number.isInteger).slice(0, 100);
  const { visible } = await loadCatalogue(c.env.DB);
  c.header('Cache-Control', 'no-store');
  return c.json(
    visible.filter(({ id }) => ids.includes(id)).map(({ id, slug, model, nameEn, price, stock, image }) => ({ id, slug, model, nameEn, price, stock, image })),
  );
});

api.post('/orders', async (c) => {
  const { success } = await c.env.ORDER_LIMIT.limit({ key: c.req.header('CF-Connecting-IP') ?? 'unknown' });
  if (!success) throw new HttpError(429, 'أرسلت طلبات كثيرة، انتظر دقيقة ثم أعد المحاولة');
  await recordOrder(c.env.DB, await loadCatalogue(c.env.DB), await c.req.json().catch(() => null));
  return c.body(null, 201);
});
