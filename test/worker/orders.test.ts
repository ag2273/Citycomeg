import { describe, expect, it } from 'vitest';
import type { Order, OrderSummary, ProductSummary } from '../../src/shared/types.ts';
import { asAdmin, sendOrder } from './support.ts';

const CUSTOMER = { name: 'محمد سمير', phone: '01012345678', note: 'التسليم في مدينة نصر' };

async function placed(items: { id: number; quantity: number }[]): Promise<Order> {
  expect((await sendOrder({ ...CUSTOMER, items })).status).toBe(201);
  const { orders } = await (await asAdmin('GET', '/orders')).json<{ orders: OrderSummary[] }>();
  return (await asAdmin('GET', `/orders/${orders[0]!.id}`)).json<Order>();
}
const move = (order: Order, status: string) => asAdmin('PATCH', `/orders/${order.id}/status`, { status });
async function stockOf(id: number): Promise<number | null> {
  const { products } = await (await asAdmin('GET', '/catalogue')).json<{ products: ProductSummary[] }>();
  return products.find((product) => product.id === id)!.stock;
}

describe('recording an Order', () => {
  it('uses catalogue prices and Models, whatever the browser claims', async () => {
    const response = await sendOrder({ ...CUSTOMER, items: [{ id: 1, quantity: 2, price: 1, model: 'FAKE' }, { id: 4, quantity: 1 }] });
    expect(response.status).toBe(201);
    const { orders, counts } = await (await asAdmin('GET', '/orders?status=new')).json<{ orders: OrderSummary[]; counts: Record<string, number> }>();
    expect(counts).toEqual({ new: 1 });
    expect(orders[0]).toMatchObject({ customerName: 'محمد سمير', phone: '01012345678', status: 'new', provisionalTotal: 9998 });
    const order = await (await asAdmin('GET', `/orders/${orders[0]!.id}`)).json<Order>();
    expect(order.lines).toMatchObject([
      { model: 'DGS-F1024', quantity: 2, price: 4999, image: '/media/a.webp' },
      { model: 'FS6622', quantity: 1, price: null },
    ]);
  });

  it.each([
    ['no name', { ...CUSTOMER, name: ' ', items: [{ id: 1, quantity: 1 }] }],
    ['a phone that cannot be called', { ...CUSTOMER, phone: '12', items: [{ id: 1, quantity: 1 }] }],
    ['an empty Cart', { ...CUSTOMER, items: [] }],
    ['only Hidden Products', { ...CUSTOMER, items: [{ id: 6, quantity: 1 }] }],
    ['a negative quantity', { ...CUSTOMER, items: [{ id: 1, quantity: -1 }] }],
    ['something that is not an Order', 'hello'],
  ])('refuses %s', async (_, body) => {
    expect((await sendOrder(body)).status).toBe(400);
  });

  it('limits how often one Visitor can send', async () => {
    const statuses = [];
    for (let index = 0; index < 12; index++) statuses.push((await sendOrder({ ...CUSTOMER, items: [{ id: 1, quantity: 1 }] }, '203.0.113.9')).status);
    expect(statuses.slice(0, 10)).toEqual(Array(10).fill(201));
    expect(statuses.at(-1)).toBe(429);
  });
});

describe('handling an Order', () => {
  it('takes stock once when confirmed', async () => {
    const order = await placed([{ id: 1, quantity: 4 }]);
    expect(await stockOf(1)).toBe(15);
    expect((await move(order, 'confirmed')).status).toBe(200);
    expect((await move(order, 'confirmed')).status).toBe(409);
    expect(await stockOf(1)).toBe(11);
  });

  it('never takes more than there is, and gives back exactly what it took', async () => {
    const order = await placed([{ id: 2, quantity: 5 }]);
    await move(order, 'confirmed');
    expect(await stockOf(2)).toBe(0);
    expect((await move(order, 'cancelled')).status).toBe(200);
    expect(await stockOf(2)).toBe(1);
    expect((await move(order, 'cancelled')).status).toBe(409);
    expect(await stockOf(2)).toBe(1);
  });

  it('leaves Untracked Stock alone', async () => {
    const order = await placed([{ id: 3, quantity: 5 }]);
    await move(order, 'confirmed');
    expect(await stockOf(3)).toBeNull();
    await move(order, 'cancelled');
    expect(await stockOf(3)).toBeNull();
  });

  it('gives nothing back when an Order was never confirmed', async () => {
    const order = await placed([{ id: 1, quantity: 4 }]);
    await move(order, 'cancelled');
    expect(await stockOf(1)).toBe(15);
  });

  it('delivers only a Confirmed Order', async () => {
    const order = await placed([{ id: 1, quantity: 1 }]);
    expect((await move(order, 'delivered')).status).toBe(409);
    await move(order, 'confirmed');
    expect(await (await move(order, 'delivered')).json()).toMatchObject({ status: 'delivered' });
    expect((await move(order, 'cancelled')).status).toBe(409);
  });

  it('fills in the price of a Product that was Price on Request', async () => {
    const order = await placed([{ id: 1, quantity: 2 }, { id: 4, quantity: 3 }]);
    const response = await asAdmin('PATCH', `/orders/${order.id}/prices`, { prices: [{ position: 1, price: 1000 }] });
    expect(await response.json()).toMatchObject({ provisionalTotal: 12998, lines: [{ price: 4999 }, { price: 1000 }] });
  });
});
