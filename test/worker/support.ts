import { env, SELF } from 'cloudflare:test';
import { generateSignedCookie } from 'hono/cookie';

export const ORIGIN = 'https://shop.example';

const CONTENT = {
  homeTitle: { ar: 'عنوان الموقع', en: 'Site title' }, homeText: { ar: 'نص', en: 'Text' }, showcase: [1], priceNotice: { ar: 'تنبيه', en: 'Notice' },
  whatsapp: '01224077567', mobile: '01125024555', landline: '02 23494014', email: 'sales@example.com', hours: { ar: 'مواعيد', en: 'Hours' },
  office: { ar: 'المكتب', en: 'Office' }, showroom: { ar: 'المعرض', en: 'Showroom' }, facebook: '', instagram: '', linkedin: '', youtube: '',
};

/** A small shop. Product 4 is Price on Request with Untracked Stock, 5 is sold out, 6 is Hidden. */
export async function seed() {
  const product = env.DB.prepare(`INSERT INTO products (id, slug, model, name_ar, name_en, brand_id, price, list_price, stock, ports, poe, management, hidden, created_at, images, specs, description)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  await env.DB.batch([
    ...['order_lines', 'orders', 'product_categories', 'products', 'categories', 'brands', 'site_content', 'pages', 'uploads'].map((table) => env.DB.prepare(`DELETE FROM ${table}`)),
    env.DB.prepare("INSERT INTO brands (id, name) VALUES (1, 'D-Link'), (2, 'TP-Link'), (3, 'Cisco')"),
    env.DB.prepare(`INSERT INTO categories (id, slug, name_ar, name_en, position) VALUES
      (10, 'switches', 'سويتشات', 'Switches', 0), (20, 'routers', 'راوترات', 'Routers', 1), (30, 'racks', 'راكات', 'Racks', 2)`),
    product.bind(1, 'dgs-f1024', 'DGS-F1024', 'سويتش جيجابت 24 منفذًا', 'D-Link 24 Port Switch', 1, 4999, null, 15, 24, 0, 'unmanaged', 0, '2026-01-06', '["/media/a.webp","/media/b.webp"]', '[{"label":"المنافذ","value":"24 × Gigabit"}]', '<p>Quiet <strong>desktop</strong> switch</p>'),
    product.bind(2, 'tl-sg3452p', 'TL-SG3452P', null, 'TP-Link 48 Port PoE Switch', 2, 28500, 30000, 1, 48, 1, 'managed', 0, '2026-01-05', '["/media/c.webp"]', '[]', ''),
    product.bind(3, 'er7206', 'ER7206', null, 'TP-Link VPN Router', 2, 11500, null, null, 6, 0, 'managed', 0, '2026-01-04', '[]', '[]', ''),
    product.bind(4, 'fs6622', 'FS6622', 'راك 22 وحدة', '22U Server Rack', null, null, null, null, null, 0, null, 0, '2026-01-03', '[]', '[]', ''),
    product.bind(5, 'des-1008', 'DES-1008', null, 'D-Link 8 Port Switch', 1, 500, null, 0, 8, 0, 'unmanaged', 0, '2026-01-02', '[]', '[]', ''),
    product.bind(6, 'secret-1', 'SECRET-1', null, 'Unreleased Switch', 1, 100, null, 5, 8, 0, null, 1, '2026-01-01', '[]', '[]', ''),
    env.DB.prepare('INSERT INTO product_categories (product_id, category_id) VALUES (1, 10), (2, 10), (5, 10), (6, 10), (3, 20), (4, 30)'),
    env.DB.prepare('INSERT INTO site_content (id, content) VALUES (1, ?)').bind(JSON.stringify(CONTENT)),
    env.DB.prepare("INSERT INTO pages (slug, title_ar, title_en, body_ar, body_en) VALUES ('about-us', 'من نحن', 'About us', '<p>نبذة</p>', '<p>About</p>')"),
    env.DB.prepare('UPDATE catalogue_version SET version = version + 1'),
  ]);
}

export const visit = (path: string, init?: RequestInit) => SELF.fetch(ORIGIN + path, { redirect: 'manual', ...init });
export const read = async (path: string) => (await visit(path)).text();

/** Models on a listing page, in order. */
export async function models(path: string): Promise<string[]> {
  const html = await read(path);
  return [...html.slice(html.indexOf('class="results"')).matchAll(/<h3><span dir="ltr" class="model ">([^<]+)</g)].map((match) => match[1]!);
}

/** Calls the admin API as a signed-in Admin. */
export async function asAdmin(method: string, path: string, body?: unknown, options: { email?: string; headers?: Record<string, string> } = {}) {
  return visit(`/admin/api${path}`, {
    method,
    headers: {
      Cookie: await sessionCookie(options.email ?? 'boss@example.com'),
      ...(method !== 'GET' && { Origin: ORIGIN }),
      ...options.headers,
    },
    ...(body !== undefined && { body: body instanceof Blob ? body : JSON.stringify(body) }),
  });
}

/** The Cookie header a browser sends after signing in. */
export async function sessionCookie(email: string, expires = Date.now() + 60_000): Promise<string> {
  const cookie = await generateSignedCookie('citycom_admin', JSON.stringify({ email, expires }), 'test-session-secret-test-session-secret');
  return cookie.split(';')[0]!;
}

export const sendOrder = (body: unknown, ip: string = crypto.randomUUID()) =>
  visit('/api/orders', { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip } });
