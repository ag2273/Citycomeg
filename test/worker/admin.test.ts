import { env } from 'cloudflare:test';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AdminCatalogue } from '../../src/shared/admin-types.ts';
import type { Product } from '../../src/shared/types.ts';
import { asAdmin, models, ORIGIN, read, sessionCookie, visit } from './support.ts';

const catalogue = async () => (await asAdmin('GET', '/catalogue')).json<AdminCatalogue>();
const product = async (id: number) => (await catalogue()).products.find((candidate) => candidate.id === id)!;

const PRODUCT = {
  model: 'DGS-1100-08', nameAr: 'سويتش ذكي', nameEn: 'D-Link Smart Switch', brandId: 1, price: 2500, listPrice: 3000, stock: 7, lowStockAt: 2, ports: 8, poe: false,
  management: 'smart', hidden: false, featured: true, categoryIds: [10, 20], images: ['/media/a.webp'], specs: [{ label: 'المنافذ', value: '8' }], description: '<p>Good</p>',
};

describe('signing in', () => {
  afterEach(() => vi.restoreAllMocks());

  /** Goes through Google's part with an account, and returns where the shop sends the browser and the cookies it sets. */
  async function signInWith(claims: Record<string, unknown>, state?: string) {
    const begin = await visit('/admin/login');
    const google = new URL(begin.headers.get('Location')!);
    expect(google.origin).toBe('https://accounts.google.com');
    expect(google.searchParams.get('redirect_uri')).toBe(`${ORIGIN}/admin/callback`);
    const payload = btoa(JSON.stringify({ aud: 'test-client', iss: 'https://accounts.google.com', exp: Date.now() / 1000 + 600, email_verified: true, ...claims }));
    const exchange = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ id_token: `h.${payload}.s` }));
    const response = await visit(`/admin/callback?code=abc&state=${state ?? google.searchParams.get('state')}`, { headers: { Cookie: begin.headers.get('Set-Cookie')!.split(';')[0]! } });
    const session = response.headers.getSetCookie().find((cookie) => cookie.startsWith('citycom_admin='));
    expect(exchange.mock.calls.map(([address]) => address)).toEqual(state === undefined ? ['https://oauth2.googleapis.com/token'] : []);
    return { to: response.headers.get('Location'), session };
  }

  it('lets an approved address in', async () => {
    const { to, session } = await signInWith({ email: 'Helper@example.com' });
    expect(to).toBe('/admin');
    expect(session).toMatch(/HttpOnly/);
    expect(session).toMatch(/Secure/);
    const response = await visit('/admin/api/catalogue', { headers: { Cookie: session!.split(';')[0]! } });
    expect(response.status).toBe(200);
  });

  it.each([
    ['an address that is not approved', { email: 'stranger@example.com' }, '/admin?problem=refused'],
    ['an unverified address', { email: 'boss@example.com', email_verified: false }, '/admin?problem=failed'],
    ['a token made for another site', { email: 'boss@example.com', aud: 'other' }, '/admin?problem=failed'],
  ])('refuses %s', async (_, claims, expected) => {
    expect(await signInWith(claims)).toEqual({ to: expected, session: undefined });
  });

  it('refuses a sign-in that this browser did not start', async () => {
    expect(await signInWith({}, 'made-up')).toEqual({ to: '/admin?problem=failed', session: undefined });
  });
});

describe('admin access', () => {
  it('needs a valid session', async () => {
    const attempts = [
      undefined,
      `citycom_admin=${encodeURIComponent('{"email":"boss@example.com","expires":9999999999999}.bm90IGEgcmVhbCBzaWduYXR1cmUgYXQgYWxsISEhISE=')}`,
      await sessionCookie('stranger@example.com'),
      await sessionCookie('boss@example.com', Date.now() - 1000),
    ];
    for (const cookie of attempts) expect((await visit('/admin/api/catalogue', { headers: cookie ? { Cookie: cookie } : {} })).status).toBe(401);
  });

  it('refuses changes sent from another website', async () => {
    const response = await asAdmin('PATCH', '/products', { changes: [{ id: 1, price: 1 }] }, { headers: { Origin: 'https://evil.example' } });
    expect(response.status).toBe(403);
    expect((await product(1)).price).toBe(4999);
  });
});

describe('quick edits', () => {
  it('changes only the given fields, and the storefront follows', async () => {
    const response = await asAdmin('PATCH', '/products', { changes: [{ id: 1, price: 5250, listPrice: 6000 }, { id: 3, stock: 0 }, { id: 2, listPrice: null, hidden: true }, { id: 5, price: null }] });
    expect(response.status).toBe(204);
    expect(await product(1)).toMatchObject({ price: 5250, listPrice: 6000, stock: 15, hidden: false });
    expect(await product(2)).toMatchObject({ price: 28500, listPrice: null, stock: 1, hidden: true });
    expect(await product(3)).toMatchObject({ price: 11500, stock: 0 });
    expect(await product(5)).toMatchObject({ price: null, stock: 0 });
    expect(await read('/product/dgs-f1024')).toContain('5,250');
    expect((await visit('/product/tl-sg3452p')).status).toBe(404);
  });

  it.each([
    ['a price of zero', { id: 1, price: 0 }],
    ['a price that is text', { id: 1, price: '5000' }],
    ['a negative quantity', { id: 1, stock: -1 }],
    ['a List Price below the price', { id: 1, listPrice: 4000 }],
    ['a price raised above the List Price', { id: 2, price: 31000 }],
  ])('refuses %s and changes nothing', async (_, change) => {
    const response = await asAdmin('PATCH', '/products', { changes: [{ id: 3, price: 1 }, change] });
    expect(response.status).toBe(400);
    expect((await response.json<{ message: string }>()).message).toMatch(/[ء-ي]/);
    expect((await product(3)).price).toBe(11500);
  });
});

describe('editing a Product', () => {
  it('creates one that Visitors can open, and cleans its description', async () => {
    const response = await asAdmin('POST', '/products', { ...PRODUCT, description: '<p onclick="x()">Good</p><script>alert(1)</script>' });
    const { id, slug } = await response.json<{ id: number; slug: string }>();
    expect(slug).toBe('dgs-1100-08');
    expect(await (await asAdmin('GET', `/products/${id}`)).json()).toMatchObject({ ...PRODUCT, description: '<p>Good</p>' });
    expect(await models('/product-category/routers')).toEqual(['DGS-1100-08', 'ER7206']);
  });

  it('gives a second Product with the same Model its own address', async () => {
    expect(await (await asAdmin('POST', '/products', { ...PRODUCT, model: 'DGS F1024' })).json()).toMatchObject({ slug: 'dgs-f1024-2' });
  });

  it('keeps the address when the Model changes', async () => {
    expect((await asAdmin('PUT', '/products/1', PRODUCT)).status).toBe(200);
    expect(await read('/product/dgs-f1024')).toContain('DGS-1100-08');
    expect((await catalogue()).products.find(({ id }) => id === 1)!.categoryIds.sort()).toEqual([10, 20]);
  });

  it('leaves stock and prices alone when they were not edited, so an Order confirmed meanwhile keeps its effect', async () => {
    const { price: _price, listPrice: _listPrice, stock: _stock, ...untouched } = PRODUCT;
    await asAdmin('PATCH', '/products', { changes: [{ id: 1, stock: 9 }] });
    expect((await asAdmin('PUT', '/products/1', untouched)).status).toBe(200);
    expect(await product(1)).toMatchObject({ model: 'DGS-1100-08', price: 4999, listPrice: null, stock: 9 });
  });

  it('refuses images from elsewhere and unknown Categories', async () => {
    expect((await asAdmin('PUT', '/products/1', { ...PRODUCT, images: ['https://evil.example/x.png'] })).status).toBe(400);
    expect((await asAdmin('PUT', '/products/1', { ...PRODUCT, categoryIds: [999] })).status).toBe(400);
  });

  it('deletes', async () => {
    expect((await asAdmin('DELETE', '/products/1')).status).toBe(204);
    expect((await visit('/product/dgs-f1024')).status).toBe(404);
  });
});

describe('images', () => {
  const bytes = new Uint8Array([0x52, 0x49, 0x46, 0x46, 4, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 1, 2, 3]);
  const webp = new Blob([bytes]);
  const upload = async () => (await (await asAdmin('POST', '/images', webp)).json<{ path: string }>()).path;

  it('stores an image and serves it, until no Product uses it', async () => {
    const path = await upload();
    const response = await visit(path);
    expect(response.headers.get('Content-Type')).toBe('image/webp');
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(bytes);
    await asAdmin('PUT', '/products/1', { ...PRODUCT, images: [path] });
    await asAdmin('PUT', '/products/3', { ...PRODUCT, images: [path] });
    await asAdmin('PUT', '/products/1', PRODUCT);
    expect((await visit(path)).status).toBe(200);
    await asAdmin('DELETE', '/products/3');
    expect((await visit(path)).status).toBe(404);
  });

  it('clears out images that were uploaded but never saved', async () => {
    const [abandoned, used, recent] = [await upload(), await upload(), await upload()];
    await asAdmin('PUT', '/products/1', { ...PRODUCT, images: [used] });
    await env.DB.prepare("UPDATE uploads SET created_at = '2026-01-01' WHERE path != ?").bind(recent).run();
    await upload();
    expect(await Promise.all([abandoned, used, recent].map(async (path) => (await visit(path)).status))).toEqual([404, 200, 200]);
  });

  it('keeps the pictures of the Banner and the Logos of Brands, and drops replaced ones', async () => {
    const [logo, picture] = [await upload(), await upload()];
    await asAdmin('PUT', '/brands/1', { name: 'D-Link', logo });
    const { content } = await catalogue();
    const save = (image: string) => asAdmin('PUT', '/content', { ...content, banner: { seconds: 7, slides: [{ ...content.banner.slides[0]!, image }] } });
    await save(picture);
    await env.DB.prepare("UPDATE uploads SET created_at = '2020-01-01'").run();
    const next = await upload();
    const statuses = () => Promise.all([logo, picture].map(async (path) => (await visit(path)).status));
    expect(await statuses()).toEqual([200, 200]);
    await save(next);
    await asAdmin('PUT', '/brands/1', { name: 'D-Link', logo: null });
    expect(await statuses()).toEqual([404, 404]);
  });

  it('refuses files that are not images, and images that are too large', async () => {
    expect((await asAdmin('POST', '/images', new Blob(['<svg onload=alert(1)>']), { headers: { 'Content-Type': 'image/webp' } })).status).toBe(415);
    const large = new Blob([bytes, new Uint8Array(1_500_000)]);
    expect((await asAdmin('POST', '/images', large)).status).toBe(413);
  });

  it('stops well before the free storage runs out', async () => {
    await env.DB.prepare("INSERT INTO uploads (path, bytes, created_at) VALUES ('/uploads/big', 4999999990, ?)").bind(new Date().toISOString()).run();
    expect((await asAdmin('POST', '/images', webp)).status).toBe(409);
  });
});

describe('Categories and Brands', () => {
  const RACKS = { nameAr: 'خزائن', nameEn: 'Cabinets', image: null, hidden: false };

  it('reorders the storefront', async () => {
    await asAdmin('PUT', '/categories/order', { ids: [30, 10, 20] });
    const html = await read('/categories');
    expect([...html.matchAll(/class="tile" href="([^"]+)"/g)].map((match) => match[1])).toEqual(['/product-category/racks', '/product-category/switches', '/product-category/routers']);
  });

  it('hides a Category but keeps its Products reachable', async () => {
    await asAdmin('PUT', '/categories/30', { ...RACKS, hidden: true });
    expect(await read('/')).not.toContain('خزائن');
    expect((await visit('/product-category/racks')).status).toBe(404);
    expect((await visit('/product/fs6622')).status).toBe(200);
  });

  it('adds, and refuses to delete one that still has Products', async () => {
    expect((await asAdmin('POST', '/categories', { ...RACKS, nameEn: 'Fiber Tools' })).status).toBe(201);
    const added = (await catalogue()).categories.at(-1)!;
    expect(added).toMatchObject({ slug: 'fiber-tools', nameAr: 'خزائن' });
    expect((await asAdmin('DELETE', `/categories/${added.id}`)).status).toBe(204);
    expect((await asAdmin('DELETE', '/categories/10')).status).toBe(409);
  });

  it('manages Brands', async () => {
    expect((await asAdmin('POST', '/brands', { name: 'Ubiquiti', logo: null })).status).toBe(201);
    expect((await asAdmin('POST', '/brands', { name: 'd-link', logo: null })).status).toBe(409);
    expect((await asAdmin('PUT', '/brands/1', { name: 'D-LINK', logo: '/brand/logos/d-link.svg' })).status).toBe(204);
    expect((await asAdmin('DELETE', '/brands/1')).status).toBe(409);
    expect((await asAdmin('DELETE', '/brands/3')).status).toBe(204);
    expect((await catalogue()).brands.map(({ name }) => name).sort()).toEqual(['D-LINK', 'TP-Link', 'Ubiquiti']);
    expect(await read('/')).toContain('src="/brand/logos/d-link.svg" alt="D-LINK"');
  });
});

describe('site content', () => {
  it('publishes new texts and the new WhatsApp number', async () => {
    const { content } = await catalogue();
    const response = await asAdmin('PUT', '/content', { ...content, homeTitle: { ar: 'عنوان جديد', en: 'New title' }, whatsapp: '٠١٠ ١٢٣٤ ٥٦٧٨' });
    expect(response.status).toBe(204);
    expect(await read('/')).toContain('عنوان جديد');
    expect(await read('/')).toContain('https://wa.me/201012345678');
    expect(await read('/en')).toContain('New title');
  });

  it('refuses a number that cannot receive WhatsApp, and unsafe links', async () => {
    const { content } = await catalogue();
    expect((await asAdmin('PUT', '/content', { ...content, whatsapp: '0223494014' })).status).toBe(400);
    expect((await asAdmin('PUT', '/content', { ...content, facebook: 'javascript:alert(1)' })).status).toBe(400);
  });

  it('publishes the Banner as the Admin arranged it', async () => {
    const { content } = await catalogue();
    const [picture, offers, newest] = content.banner.slides;
    const banner = { seconds: 10, slides: [{ ...newest!, products: [3, 1], title: { ar: 'اخترنا لك', en: 'Our picks' } }, { ...picture!, link: '/product-category/racks' }, { ...offers!, hidden: true }] };
    expect((await asAdmin('PUT', '/content', { ...content, banner })).status).toBe(204);
    const html = await read('/');
    const shown = html.slice(html.indexOf('data-banner="10"'), html.indexOf('data-controls'));
    expect(shown).toContain('<h1>اخترنا لك</h1>');
    expect(shown.indexOf('/product/er7206')).toBeLessThan(shown.indexOf('/product/dgs-f1024'));
    expect(shown).not.toContain('/product/tl-sg3452p');
    expect(shown).not.toContain(offers!.title.ar);
    expect(await read('/en')).toContain('href="/en/product-category/racks"');
  });

  it('refuses a Banner with an unsafe link or a picture from elsewhere', async () => {
    const { content } = await catalogue();
    const withSlide = (edit: object) => asAdmin('PUT', '/content', { ...content, banner: { seconds: 7, slides: [{ ...content.banner.slides[0]!, ...edit }] } });
    for (const edit of [{ link: 'javascript:alert(1)' }, { link: '//evil.example' }, { image: 'https://evil.example/x.png' }, { color: 'pink' }]) expect((await withSlide(edit)).status).toBe(400);
  });

  it('edits a text page in both languages', async () => {
    const page = { titleAr: 'عن الشركة', titleEn: 'The company', bodyAr: '<p>نص جديد</p><script>x</script>', bodyEn: '<p>New text</p>' };
    expect((await asAdmin('PUT', '/pages/about-us', page)).status).toBe(204);
    expect(await read('/about-us')).toContain('<p>نص جديد</p></div>');
    expect(await read('/en/about-us')).toContain('New text');
    expect(await (await asAdmin('GET', '/pages/about-us')).json<Product>()).toMatchObject({ titleAr: 'عن الشركة' });
  });
});
