import type { Brand, Category, Management, Product, ProductSummary, Spec } from './shared/types.ts';
import { forgetPages } from './page-cache.ts';
import { STARTING_BANNER, type SiteContent } from './shared/site-content.ts';

/**
 * Everything lists and pages need, held in Worker memory (ADR 0001).
 * Reading it costs one database row while the version is unchanged.
 */
export interface Catalogue {
  version: number;
  /** Newest first. Includes Hidden Products; use `visible` for the storefront. */
  products: ProductSummary[];
  visible: ProductSummary[];
  categories: Category[];
  brands: Brand[];
  content: SiteContent;
}

let held: Catalogue | undefined;

export async function loadCatalogue(db: D1Database): Promise<Catalogue> {
  const current = await db.prepare('SELECT version FROM catalogue_version').first<number>('version');
  if (held && held.version === current) return held;

  const [version, products, links, categories, brands, content] = await db.batch([
    db.prepare('SELECT version FROM catalogue_version'),
    db.prepare(`SELECT id, slug, model, name_ar, name_en, brand_id, price, list_price, stock, low_stock_at, ports, poe, management,
      hidden, featured, created_at, images ->> '$[0]' AS image FROM products ORDER BY created_at DESC, id DESC`),
    db.prepare('SELECT product_id, category_id FROM product_categories'),
    db.prepare('SELECT id, slug, name_ar, name_en, image, hidden FROM categories ORDER BY position, id'),
    db.prepare('SELECT id, name, logo FROM brands ORDER BY name'),
    db.prepare('SELECT content FROM site_content'),
  ]);

  const categoryIds = Map.groupBy(links!.results as { product_id: number; category_id: number }[], (link) => link.product_id);
  const all = (products!.results as ProductRow[]).map((row) =>
    toSummary(row, (categoryIds.get(row.id) ?? []).map((link) => link.category_id)),
  );
  const loaded: Catalogue = {
    version: (version!.results[0] as { version: number }).version,
    products: all,
    visible: all.filter((product) => !product.hidden),
    categories: (categories!.results as CategoryRow[]).map((row) => ({
      id: row.id, slug: row.slug, nameAr: row.name_ar, nameEn: row.name_en, image: row.image, hidden: row.hidden === 1,
    })),
    brands: brands!.results as Brand[],
    content: { banner: STARTING_BANNER, ...JSON.parse((content!.results[0] as { content: string }).content) },
  };
  held = loaded;
  return loaded;
}

/** Runs writes in one transaction, tells every Worker to reload its copy, and drops finished pages. All catalogue writes go through here. */
export async function writeCatalogue(db: D1Database, statements: D1PreparedStatement[]): Promise<D1Result[]> {
  const results = await db.batch([...statements, db.prepare('UPDATE catalogue_version SET version = version + 1')]);
  await forgetPages();
  return results;
}

export async function loadProduct(db: D1Database, summary: ProductSummary): Promise<Product> {
  const row = await db
    .prepare('SELECT images, specs, description FROM products WHERE id = ?')
    .bind(summary.id)
    .first<{ images: string; specs: string; description: string }>();
  return {
    ...summary,
    images: JSON.parse(row?.images ?? '[]') as string[],
    specs: JSON.parse(row?.specs ?? '[]') as Spec[],
    description: row?.description ?? '',
  };
}

interface ProductRow {
  id: number;
  slug: string;
  model: string;
  name_ar: string | null;
  name_en: string;
  brand_id: number | null;
  price: number | null;
  list_price: number | null;
  stock: number | null;
  low_stock_at: number;
  ports: number | null;
  poe: number;
  management: Management | null;
  hidden: number;
  featured: number;
  created_at: string;
  image: string | null;
}

interface CategoryRow {
  id: number;
  slug: string;
  name_ar: string;
  name_en: string;
  image: string | null;
  hidden: number;
}

function toSummary(row: ProductRow, categoryIds: number[]): ProductSummary {
  return {
    id: row.id,
    slug: row.slug,
    model: row.model,
    nameAr: row.name_ar,
    nameEn: row.name_en,
    brandId: row.brand_id,
    price: row.price,
    listPrice: row.list_price,
    stock: row.stock,
    lowStockAt: row.low_stock_at,
    ports: row.ports,
    poe: row.poe === 1,
    management: row.management,
    hidden: row.hidden === 1,
    featured: row.featured === 1,
    createdAt: row.created_at,
    image: row.image,
    categoryIds,
  };
}
