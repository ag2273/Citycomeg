import { Hono, type Context } from 'hono';
import { loadCatalogue, loadProduct, writeCatalogue, type Catalogue } from '../catalogue.ts';
import { forgetPages } from '../page-cache.ts';
import type { Env } from '../env.ts';
import { listOrders, loadOrder, moveOrder, quoteOrder } from '../orders.ts';
import { cleanHtml } from '../shared/clean-html.ts';
import type { AdminCatalogue, ProductChange, TextPageInput } from '../shared/admin-types.ts';
import { westernDigits } from '../shared/format.ts';
import { MAX_SLIDE_PRODUCTS, MAX_SLIDES } from '../shared/limits.ts';
import { isEgyptianMobile } from '../shared/phone.ts';
import { SLIDE_COLORS, SLIDE_KINDS, type Banner, type SiteContent, type Slide } from '../shared/site-content.ts';
import { MANAGEMENT, type OrderStatus, type ProductSummary, type Spec } from '../shared/types.ts';
import { amount, flag, HttpError, integer, list, object, text } from '../validate.ts';
import { removeUnusedUploads, storeImage } from './images.ts';

type ApiContext = Context<{ Bindings: Env }>;

export const adminApi = new Hono<{ Bindings: Env }>();

const body = (c: ApiContext) => c.req.json<unknown>().catch(() => null).then(object);
const idOf = (c: ApiContext) => integer(Number(c.req.param('id')), 'الرقم', { min: 1, max: Number.MAX_SAFE_INTEGER });
const optional = <T>(value: unknown, read: (value: unknown) => T): T | null => (value === null ? null : read(value));
const stockOf = (value: unknown) => optional(value, (given) => integer(given, 'الكمية'));
const imagePath = (value: unknown) => {
  const path = text(value, 'الصورة', { max: 500, required: true });
  if (!/^\/(?:media|uploads|brand)\/[^\s"'<>\\]+$/.test(path) || path.includes('..')) throw new HttpError(400, 'الصورة: مسار غير صالح');
  return path;
};

adminApi.get('/catalogue', async (c) => {
  const { products, categories, brands, content } = await loadCatalogue(c.env.DB);
  const newOrders = await c.env.DB.prepare("SELECT count(*) AS count FROM orders WHERE status = 'new'").first<number>('count');
  return c.json({ products, categories, brands, content, newOrders: newOrders ?? 0 } satisfies AdminCatalogue);
});

// Products

function checkListPrice(model: string, price: number | null, listPrice: number | null): void {
  if (listPrice === null) return;
  if (price === null) throw new HttpError(400, `${model}: احذف السعر قبل الخصم، لأن السعر عند الطلب`);
  if (listPrice <= price) throw new HttpError(400, `${model}: السعر قبل الخصم يجب أن يكون أعلى من السعر`);
}

adminApi.patch('/products', async (c) => {
  const { products } = await loadCatalogue(c.env.DB);
  const known = new Map(products.map((product) => [product.id, product]));
  const changes = list((await body(c)).changes, 'التعديلات', 5000, (item): ProductChange => {
    const input = object(item);
    const id = integer(input.id, 'المنتج', { min: 1, max: Number.MAX_SAFE_INTEGER });
    const product = known.get(id);
    if (!product) throw new HttpError(409, 'حُذف أحد المنتجات، حدّث الصفحة ثم أعد المحاولة');
    const change: ProductChange = { id };
    if (input.price !== undefined) change.price = amount(input.price, `${product.model}: السعر`);
    if (input.listPrice !== undefined) change.listPrice = amount(input.listPrice, `${product.model}: السعر قبل الخصم`);
    if (input.stock !== undefined) change.stock = stockOf(input.stock);
    if (input.hidden !== undefined) change.hidden = flag(input.hidden, 'الظهور');
    checkListPrice(product.model, change.price === undefined ? product.price : change.price, change.listPrice === undefined ? product.listPrice : change.listPrice);
    return change;
  });
  // One statement for any number of Products. json_type is NULL only when a field was left out, which means "keep it".
  const field = (name: string, column: string) => `${column} = iif(json_type(edit.value, '$.${name}') IS NULL, products.${column}, edit.value ->> '${name}')`;
  await writeCatalogue(c.env.DB, [
    c.env.DB
      .prepare(`UPDATE products SET ${field('price', 'price')}, ${field('listPrice', 'list_price')}, ${field('stock', 'stock')}, ${field('hidden', 'hidden')}
        FROM json_each(?) AS edit WHERE products.id = edit.value ->> 'id'`)
      .bind(JSON.stringify(changes)),
  ]);
  return c.body(null, 204);
});

adminApi.get('/products/:id', async (c) => {
  const summary = (await loadCatalogue(c.env.DB)).products.find(({ id }) => id === idOf(c));
  if (!summary) throw new HttpError(404, 'لم نجد هذا المنتج');
  return c.json(await loadProduct(c.env.DB, summary));
});

interface ProductWrite {
  columns: Record<string, string | number | null>;
  slugBase: string;
  categoryIds: number[];
  images: string[];
}

/**
 * Reads a Product into its database columns. When editing, `current` is the Product as it is now: price, List Price and stock
 * that the Admin did not touch are left out, so saving a description cannot undo a stock change made by an Order meanwhile.
 */
function readProduct(input: Record<string, unknown>, catalogue: Catalogue, current?: ProductSummary): ProductWrite {
  const model = text(input.model, 'رقم الطراز', { max: 80, required: true });
  const kept = (key: 'price' | 'listPrice' | 'stock') => current !== undefined && input[key] === undefined;
  const price = kept('price') ? current!.price : amount(input.price, 'السعر');
  const listPrice = kept('listPrice') ? current!.listPrice : amount(input.listPrice, 'السعر قبل الخصم');
  checkListPrice(model, price, listPrice);
  const brandId = optional(input.brandId, (value) => integer(value, 'العلامة التجارية', { max: Number.MAX_SAFE_INTEGER }));
  if (brandId !== null && !catalogue.brands.some(({ id }) => id === brandId)) throw new HttpError(400, 'العلامة التجارية غير موجودة');
  const categoryIds = [...new Set(list(input.categoryIds, 'الأقسام', 100, (value) => integer(value, 'القسم', { max: Number.MAX_SAFE_INTEGER })))];
  if (categoryIds.some((id) => !catalogue.categories.some((category) => category.id === id))) throw new HttpError(400, 'أحد الأقسام غير موجود');
  const images = list(input.images, 'الصور', 20, imagePath);
  const specs = list(input.specs, 'المواصفات', 60, (item): Spec => {
    const spec = object(item);
    return { label: text(spec.label, 'اسم المواصفة', { max: 100, required: true }), value: text(spec.value, 'قيمة المواصفة', { max: 500, required: true }) };
  });
  return {
    slugBase: model,
    categoryIds,
    images,
    columns: {
      model,
      name_ar: optional(input.nameAr, (value) => text(value, 'الاسم بالعربية', { max: 300 })) || null,
      name_en: text(input.nameEn, 'الاسم بالإنجليزية', { max: 300, required: true }),
      brand_id: brandId,
      ...(!kept('price') && { price }),
      ...(!kept('listPrice') && { list_price: listPrice }),
      ...(!kept('stock') && { stock: stockOf(input.stock) }),
      low_stock_at: integer(input.lowStockAt, 'حد التنبيه'),
      ports: optional(input.ports, (value) => integer(value, 'عدد المنافذ', { min: 1, max: 1000 })),
      poe: Number(flag(input.poe, 'PoE')),
      management: optional(input.management, (value) => {
        const known = MANAGEMENT.find((management) => management === value);
        if (!known) throw new HttpError(400, 'نوع الإدارة غير معروف');
        return known;
      }),
      hidden: Number(flag(input.hidden, 'الظهور')),
      featured: Number(flag(input.featured, 'مميز')),
      images: JSON.stringify(images),
      specs: JSON.stringify(specs),
      description: cleanHtml(text(input.description, 'الوصف', { max: 60_000 })),
    },
  };
}

const linkCategories = (db: D1Database, slug: string, categoryIds: number[]) => [
  db.prepare('DELETE FROM product_categories WHERE product_id = (SELECT id FROM products WHERE slug = ?)').bind(slug),
  db
    .prepare('INSERT INTO product_categories (product_id, category_id) SELECT (SELECT id FROM products WHERE slug = ?), value FROM json_each(?)')
    .bind(slug, JSON.stringify(categoryIds)),
];

function freeSlug(name: string, taken: Iterable<{ slug: string }>): string {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'product';
  const used = new Set([...taken].map(({ slug }) => slug));
  let slug = base;
  for (let number = 2; used.has(slug); number++) slug = `${base}-${number}`;
  return slug;
}

adminApi.post('/products', async (c) => {
  const catalogue = await loadCatalogue(c.env.DB);
  const product = readProduct(await body(c), catalogue);
  const slug = freeSlug(product.slugBase, catalogue.products);
  await writeCatalogue(c.env.DB, [
    c.env.DB
      .prepare(`INSERT INTO products (slug, created_at, ${Object.keys(product.columns).join()}) VALUES (?, ?, ${Object.keys(product.columns).map(() => '?').join()})`)
      .bind(slug, new Date().toISOString(), ...Object.values(product.columns)),
    ...linkCategories(c.env.DB, slug, product.categoryIds),
  ]);
  const id = await c.env.DB.prepare('SELECT id FROM products WHERE slug = ?').bind(slug).first<number>('id');
  return c.json({ id, slug }, 201);
});

adminApi.put('/products/:id', async (c) => {
  const catalogue = await loadCatalogue(c.env.DB);
  const current = catalogue.products.find(({ id }) => id === idOf(c));
  if (!current) throw new HttpError(404, 'لم نجد هذا المنتج');
  const product = readProduct(await body(c), catalogue, current);
  const { images } = await loadProduct(c.env.DB, current);
  // The address stays the same when the Model changes, so shared links and search results keep working.
  await writeCatalogue(c.env.DB, [
    c.env.DB.prepare(`UPDATE products SET ${Object.keys(product.columns).map((column) => `${column} = ?`).join()} WHERE id = ?`).bind(...Object.values(product.columns), current.id),
    ...linkCategories(c.env.DB, current.slug, product.categoryIds),
  ]);
  await removeUnusedUploads(c.env, images.filter((image) => !product.images.includes(image)));
  return c.json({ id: current.id, slug: current.slug });
});

adminApi.delete('/products/:id', async (c) => {
  const catalogue = await loadCatalogue(c.env.DB);
  const current = catalogue.products.find(({ id }) => id === idOf(c));
  if (!current) throw new HttpError(404, 'لم نجد هذا المنتج');
  const { images } = await loadProduct(c.env.DB, current);
  await writeCatalogue(c.env.DB, [c.env.DB.prepare('DELETE FROM products WHERE id = ?').bind(current.id)]);
  await removeUnusedUploads(c.env, images);
  return c.body(null, 204);
});

adminApi.post('/images', async (c) => c.json({ path: await storeImage(c.env, c.req.raw) }, 201));

// Categories and Brands

const names = (input: Record<string, unknown>) => ({
  nameAr: text(input.nameAr, 'الاسم بالعربية', { max: 80, required: true }),
  nameEn: text(input.nameEn, 'الاسم بالإنجليزية', { max: 80, required: true }),
  image: optional(input.image, imagePath),
  hidden: flag(input.hidden, 'الظهور'),
});

adminApi.post('/categories', async (c) => {
  const { nameAr, nameEn, image, hidden } = names(await body(c));
  const { categories } = await loadCatalogue(c.env.DB);
  await writeCatalogue(c.env.DB, [
    c.env.DB
      .prepare('INSERT INTO categories (slug, name_ar, name_en, image, hidden, position) VALUES (?, ?, ?, ?, ?, (SELECT coalesce(max(position), 0) + 1 FROM categories))')
      .bind(freeSlug(nameEn, categories), nameAr, nameEn, image, Number(hidden)),
  ]);
  return c.body(null, 201);
});

adminApi.put('/categories/order', async (c) => {
  const ids = list((await body(c)).ids, 'الأقسام', 200, (value) => integer(value, 'القسم', { max: Number.MAX_SAFE_INTEGER }));
  await writeCatalogue(c.env.DB, [
    c.env.DB.prepare('UPDATE categories SET position = place.key FROM json_each(?) AS place WHERE categories.id = place.value').bind(JSON.stringify(ids)),
  ]);
  return c.body(null, 204);
});

adminApi.put('/categories/:id', async (c) => {
  const id = idOf(c);
  const { nameAr, nameEn, image, hidden } = names(await body(c));
  const current = (await loadCatalogue(c.env.DB)).categories.find((category) => category.id === id);
  if (!current) throw new HttpError(404, 'لم نجد هذا القسم');
  await writeCatalogue(c.env.DB, [
    c.env.DB.prepare('UPDATE categories SET name_ar = ?, name_en = ?, image = ?, hidden = ? WHERE id = ?').bind(nameAr, nameEn, image, Number(hidden), id),
  ]);
  if (current.image && current.image !== image) await removeUnusedUploads(c.env, [current.image]);
  return c.body(null, 204);
});

adminApi.delete('/categories/:id', async (c) => {
  const id = idOf(c);
  const { products, categories } = await loadCatalogue(c.env.DB);
  if (products.some(({ categoryIds }) => categoryIds.includes(id))) throw new HttpError(409, 'القسم فيه منتجات. انقلها إلى قسم آخر أولًا، أو أخفِ القسم');
  await writeCatalogue(c.env.DB, [c.env.DB.prepare('DELETE FROM categories WHERE id = ?').bind(id)]);
  await removeUnusedUploads(c.env, categories.flatMap((category) => (category.id === id && category.image) || []));
  return c.body(null, 204);
});

async function brandInput(c: ApiContext, ownId?: number): Promise<{ name: string; logo: string | null }> {
  const input = await body(c);
  const name = text(input.name, 'اسم العلامة', { max: 60, required: true });
  const { brands } = await loadCatalogue(c.env.DB);
  if (brands.some((brand) => brand.id !== ownId && brand.name.toLowerCase() === name.toLowerCase())) throw new HttpError(409, 'هذه العلامة موجودة بالفعل');
  return { name, logo: optional(input.logo, imagePath) };
}

adminApi.post('/brands', async (c) => {
  const { name, logo } = await brandInput(c);
  await writeCatalogue(c.env.DB, [c.env.DB.prepare('INSERT INTO brands (name, logo) VALUES (?, ?)').bind(name, logo)]);
  return c.body(null, 201);
});

adminApi.put('/brands/:id', async (c) => {
  const id = idOf(c);
  const { name, logo } = await brandInput(c, id);
  const current = (await loadCatalogue(c.env.DB)).brands.find((brand) => brand.id === id);
  if (!current) throw new HttpError(404, 'لم نجد هذه العلامة');
  await writeCatalogue(c.env.DB, [c.env.DB.prepare('UPDATE brands SET name = ?, logo = ? WHERE id = ?').bind(name, logo, id)]);
  if (current.logo && current.logo !== logo) await removeUnusedUploads(c.env, [current.logo]);
  return c.body(null, 204);
});

adminApi.delete('/brands/:id', async (c) => {
  const id = idOf(c);
  const { products, brands } = await loadCatalogue(c.env.DB);
  if (products.some(({ brandId }) => brandId === id)) throw new HttpError(409, 'توجد منتجات بهذه العلامة، غيّر علامتها أولًا');
  await writeCatalogue(c.env.DB, [c.env.DB.prepare('DELETE FROM brands WHERE id = ?').bind(id)]);
  await removeUnusedUploads(c.env, brands.flatMap((brand) => (brand.id === id && brand.logo) || []));
  return c.body(null, 204);
});

// Orders

const STATUSES: OrderStatus[] = ['new', 'confirmed', 'delivered', 'cancelled'];

adminApi.get('/orders', async (c) =>
  c.json(await listOrders(c.env.DB, STATUSES.find((status) => status === c.req.query('status')) ?? null, Math.max(1, Math.trunc(Number(c.req.query('page'))) || 1))),
);
adminApi.get('/orders/:id', async (c) => c.json(await loadOrder(c.env.DB, idOf(c))));
adminApi.patch('/orders/:id/prices', async (c) => c.json(await quoteOrder(c.env.DB, idOf(c), await body(c))));
adminApi.patch('/orders/:id/status', async (c) => c.json(await moveOrder(c.env.DB, idOf(c), (await body(c)).status)));

// Site content

const choice = <T extends string>(value: unknown, choices: readonly T[], label: string): T => {
  const found = choices.find((known) => known === value);
  if (!found) throw new HttpError(400, `${label}: قيمة غير معروفة`);
  return found;
};

function readBanner(value: unknown): Banner {
  const input = object(value);
  const slides = list(input.slides, 'صفحات البانر', MAX_SLIDES, (item): Slide => {
    const slide = object(item);
    const both = (key: 'label' | 'title' | 'text' | 'button', label: string, max: number, required = true) => {
      const given = object(slide[key]);
      return { ar: text(given.ar, `البانر، ${label} (عربي)`, { max, required }), en: text(given.en, `البانر، ${label} (إنجليزي)`, { max, required }) };
    };
    const link = text(slide.link, 'البانر، رابط الزر', { max: 300, required: true });
    if (!/^(?:https:\/\/|\/(?![\/\\]))[^\s"'<>]*$/.test(link)) throw new HttpError(400, 'البانر، رابط الزر: يجب أن يبدأ بـ / أو https://');
    return {
      kind: choice(slide.kind, SLIDE_KINDS, 'نوع صفحة البانر'),
      color: choice(slide.color, SLIDE_COLORS, 'لون صفحة البانر'),
      label: both('label', 'الاسم المختصر', 30),
      title: both('title', 'العنوان', 120),
      text: both('text', 'النص', 300, false),
      button: both('button', 'نص الزر', 40),
      link,
      image: optional(slide.image, imagePath),
      mobileImage: optional(slide.mobileImage, imagePath),
      showBrands: flag(slide.showBrands, 'لوجوهات العلامات'),
      products: list(slide.products, 'منتجات البانر', MAX_SLIDE_PRODUCTS, (id) => integer(id, 'المنتج', { max: Number.MAX_SAFE_INTEGER })),
      hidden: flag(slide.hidden, 'الظهور'),
    };
  });
  return { seconds: integer(input.seconds, 'مدة كل صفحة', { min: 3, max: 60 }), slides };
}

adminApi.put('/content', async (c) => {
  const input = await body(c);
  const line = (key: keyof SiteContent, label: string, max = 200, required = false) => text(input[key], label, { max, required });
  const both = (key: keyof SiteContent, label: string, max = 400) => {
    const value = object(input[key]);
    return { ar: text(value.ar, `${label} (عربي)`, { max, required: true }), en: text(value.en, `${label} (إنجليزي)`, { max, required: true }) };
  };
  const address = (key: keyof SiteContent, label: string) => {
    const value = line(key, label, 300);
    if (value && !/^https:\/\/[^\s"'<>]+$/.test(value)) throw new HttpError(400, `${label}: يجب أن يبدأ الرابط بـ https://`);
    return value;
  };
  const whatsapp = westernDigits(line('whatsapp', 'رقم واتساب', 20, true)).replace(/[\s-]/g, '');
  if (!isEgyptianMobile(whatsapp)) throw new HttpError(400, 'رقم واتساب: اكتب رقم هاتف محمول مصري من 11 رقمًا، مثل 01012345678');
  const content: SiteContent = {
    homeTitle: both('homeTitle', 'عنوان الصفحة الرئيسية', 120),
    homeText: both('homeText', 'نص الصفحة الرئيسية'),
    banner: readBanner(input.banner),
    priceNotice: both('priceNotice', 'تنبيه الأسعار'),
    whatsapp,
    mobile: line('mobile', 'الهاتف المحمول الإضافي', 30),
    landline: line('landline', 'الهاتف الأرضي', 30),
    email: line('email', 'البريد الإلكتروني'),
    hours: both('hours', 'مواعيد العمل'),
    office: both('office', 'عنوان المكتب'),
    showroom: both('showroom', 'عنوان المعرض'),
    facebook: address('facebook', 'Facebook'),
    instagram: address('instagram', 'Instagram'),
    linkedin: address('linkedin', 'LinkedIn'),
    youtube: address('youtube', 'YouTube'),
  };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(content.email)) throw new HttpError(400, 'البريد الإلكتروني غير صحيح');
  const pictures = ({ slides }: Banner) => slides.flatMap(({ image, mobileImage }) => [image, mobileImage]).filter((path) => path !== null);
  const before = pictures((await loadCatalogue(c.env.DB)).content.banner);
  await writeCatalogue(c.env.DB, [c.env.DB.prepare('UPDATE site_content SET content = ?').bind(JSON.stringify(content))]);
  await removeUnusedUploads(c.env, before.filter((path) => !pictures(content.banner).includes(path)));
  return c.body(null, 204);
});

adminApi.get('/pages/:slug', async (c) => {
  const page = await c.env.DB.prepare('SELECT title_ar AS titleAr, title_en AS titleEn, body_ar AS bodyAr, body_en AS bodyEn FROM pages WHERE slug = ?')
    .bind(c.req.param('slug'))
    .first<TextPageInput>();
  if (!page) throw new HttpError(404, 'لم نجد هذه الصفحة');
  return c.json(page);
});

adminApi.put('/pages/:slug', async (c) => {
  const input = await body(c);
  const title = (key: string) => text(input[key], 'العنوان', { max: 120, required: true });
  const html = (key: string) => cleanHtml(text(input[key], 'النص', { max: 60_000 }));
  const { meta } = await c.env.DB.prepare('UPDATE pages SET title_ar = ?, title_en = ?, body_ar = ?, body_en = ? WHERE slug = ?')
    .bind(title('titleAr'), title('titleEn'), html('bodyAr'), html('bodyEn'), c.req.param('slug'))
    .run();
  if (!meta.changes) throw new HttpError(404, 'لم نجد هذه الصفحة');
  await forgetPages();
  return c.body(null, 204);
});
