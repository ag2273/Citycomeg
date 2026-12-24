import type { Catalogue } from './catalogue.ts';
import { searchProducts } from './shared/search.ts';
import type { Category, Management, ProductSummary } from './shared/types.ts';

export const PAGE_SIZE = 24;
export const PORT_RANGES = ['1-10', '11-20', '21-30', '31-'] as const;
export type PortRange = (typeof PORT_RANGES)[number];
const MANAGEMENT: Management[] = ['unmanaged', 'smart', 'managed'];
const SORTS = ['new', 'price-asc', 'price-desc'] as const;
export type Sort = (typeof SORTS)[number];

/** What a Visitor chose on a listing page. It travels in the page address. */
export interface Choices {
  query: string;
  brands: number[];
  ports: PortRange[];
  poe: boolean;
  management: Management[];
  min: number | null;
  max: number | null;
  available: boolean;
  onSale: boolean;
  sort: Sort;
  page: number;
}

export interface Listing {
  products: ProductSummary[];
  total: number;
  page: number;
  pageCount: number;
  /** Options worth offering in this section, with how many Products each has. */
  options: { brands: { id: number; name: string; count: number }[]; ports: { range: PortRange; count: number }[]; poe: number; management: { value: Management; count: number }[]; available: number; onSale: number };
}

export function readChoices(params: URLSearchParams): Choices {
  const amount = (name: string) => {
    const value = Number(params.get(name)?.replace(/,/g, '') || NaN);
    return Number.isFinite(value) && value >= 0 ? value : null;
  };
  return {
    query: (params.get('q') ?? '').trim().slice(0, 100),
    brands: params.getAll('brand').map(Number).filter(Number.isInteger),
    ports: PORT_RANGES.filter((range) => params.getAll('ports').includes(range)),
    poe: params.has('poe'),
    management: MANAGEMENT.filter((value) => params.getAll('management').includes(value)),
    min: amount('min'),
    max: amount('max'),
    available: params.has('available'),
    onSale: params.has('sale'),
    sort: SORTS.find((sort) => sort === params.get('sort')) ?? 'new',
    page: Math.max(1, Math.trunc(Number(params.get('page'))) || 1),
  };
}

export function writeChoices(choices: Choices): string {
  const params = new URLSearchParams();
  if (choices.query) params.set('q', choices.query);
  choices.brands.forEach((id) => params.append('brand', String(id)));
  choices.ports.forEach((range) => params.append('ports', range));
  if (choices.poe) params.set('poe', '1');
  choices.management.forEach((value) => params.append('management', value));
  if (choices.min !== null) params.set('min', String(choices.min));
  if (choices.max !== null) params.set('max', String(choices.max));
  if (choices.available) params.set('available', '1');
  if (choices.onSale) params.set('sale', '1');
  if (choices.sort !== 'new') params.set('sort', choices.sort);
  if (choices.page > 1) params.set('page', String(choices.page));
  const text = params.toString();
  return text ? `?${text}` : '';
}

export function browse(catalogue: Catalogue, choices: Choices, category?: Category): Listing {
  const section = searchProducts(
    category ? catalogue.visible.filter((product) => product.categoryIds.includes(category.id)) : catalogue.visible,
    choices.query,
    (product) => brandName(catalogue, product) ?? '',
  );

  const matching = section.filter(
    (product) =>
      (!choices.brands.length || (product.brandId !== null && choices.brands.includes(product.brandId))) &&
      (!choices.ports.length || choices.ports.some((range) => hasPorts(product, range))) &&
      (!choices.poe || product.poe) &&
      (!choices.management.length || (product.management !== null && choices.management.includes(product.management))) &&
      (choices.min === null || (product.price !== null && product.price >= choices.min)) &&
      (choices.max === null || (product.price !== null && product.price <= choices.max)) &&
      (!choices.available || product.stock !== 0) &&
      (!choices.onSale || product.listPrice !== null),
  );
  if (choices.sort !== 'new') {
    const direction = choices.sort === 'price-asc' ? 1 : -1;
    // Price on Request always goes last, whichever way prices are sorted.
    matching.sort((a, b) => (a.price === null ? 1 : 0) - (b.price === null ? 1 : 0) || direction * ((a.price ?? 0) - (b.price ?? 0)));
  }

  const pageCount = Math.max(1, Math.ceil(matching.length / PAGE_SIZE));
  const page = Math.min(choices.page, pageCount);
  const count = (test: (product: ProductSummary) => boolean) => section.filter(test).length;
  return {
    products: matching.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    total: matching.length,
    page,
    pageCount,
    options: {
      brands: catalogue.brands
        .map((brand) => ({ ...brand, count: count((product) => product.brandId === brand.id) }))
        .filter((brand) => brand.count > 0)
        .sort((a, b) => b.count - a.count),
      ports: PORT_RANGES.map((range) => ({ range, count: count((product) => hasPorts(product, range)) })).filter((option) => option.count > 0),
      poe: count((product) => product.poe),
      management: MANAGEMENT.map((value) => ({ value, count: count((product) => product.management === value) })).filter((option) => option.count > 0),
      available: count((product) => product.stock !== 0),
      onSale: count((product) => product.listPrice !== null),
    },
  };
}

function hasPorts(product: ProductSummary, range: PortRange): boolean {
  const [from, to] = range.split('-');
  return product.ports !== null && product.ports >= Number(from) && product.ports <= (to ? Number(to) : Infinity);
}

export const brandName = (catalogue: Catalogue, product: ProductSummary): string | null =>
  catalogue.brands.find((brand) => brand.id === product.brandId)?.name ?? null;

export const visibleCategories = (catalogue: Catalogue): (Category & { count: number })[] =>
  catalogue.categories
    .filter((category) => !category.hidden)
    .map((category) => ({ ...category, count: catalogue.visible.filter((product) => product.categoryIds.includes(category.id)).length }))
    .filter((category) => category.count > 0);

/** Products that complete an order: other kinds of the same Brand first, then more from the same Category. */
export function relatedProducts(catalogue: Catalogue, product: ProductSummary, limit = 4): ProductSummary[] {
  const sellable = catalogue.visible.filter((other) => other.id !== product.id && other.price !== null && other.stock !== 0 && other.image);
  const sameCategory = (other: ProductSummary) => other.categoryIds.some((id) => product.categoryIds.includes(id));
  const complements = sellable.filter((other) => !sameCategory(other) && other.categoryIds.some((id) => COMPLEMENTS.includes(slugOf(catalogue, id))));
  const onePerCategory = [...Map.groupBy(complements, (other) => other.categoryIds[0]).values()].map(
    (group) => group.find((other) => other.brandId === product.brandId) ?? group[0]!,
  );
  return [...onePerCategory.slice(0, limit - 1), ...sellable.filter(sameCategory)].slice(0, limit);
}

const COMPLEMENTS = ['cables-accessories', 'network-accessories', 'rack', 'tools'];
const slugOf = (catalogue: Catalogue, id: number) => catalogue.categories.find((category) => category.id === id)?.slug ?? '';
