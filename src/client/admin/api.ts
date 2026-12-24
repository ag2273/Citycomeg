import type { AdminCatalogue, ProductChange, ProductInput, TextPageInput } from '../../shared/admin-types.ts';
import type { SiteContent } from '../../shared/site-content.ts';
import type { Brand, Category, Order, OrderStatus, OrderSummary, Product } from '../../shared/types.ts';

/** Every message is Arabic and can be shown as it is. */
export class ApiError extends Error {}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/admin/api${path}`, {
      method,
      ...(body instanceof Blob ? { body } : body !== undefined && { body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } }),
    });
  } catch {
    throw new ApiError('تعذر الاتصال بالموقع. تحقق من الإنترنت ثم أعد المحاولة');
  }
  if (response.ok) return (response.headers.get('Content-Type')?.includes('json') ? await response.json() : undefined) as T;
  const message = await response.json<{ message?: string }>().then((error) => error.message, () => undefined);
  throw new ApiError(message ?? 'حدث خطأ غير متوقع، أعد المحاولة');
}

export type CategoryInput = Pick<Category, 'nameAr' | 'nameEn' | 'image' | 'hidden'>;

export type BrandInput = Pick<Brand, 'name' | 'logo'>;

export const server = {
  catalogue: () => call<AdminCatalogue>('GET', '/catalogue'),
  changeProducts: (changes: ProductChange[]) => call<void>('PATCH', '/products', { changes }),
  product: (id: number) => call<Product>('GET', `/products/${id}`),
  saveProduct: (id: number | null, product: ProductInput) => call<{ id: number; slug: string }>(id === null ? 'POST' : 'PUT', id === null ? '/products' : `/products/${id}`, product),
  deleteProduct: (id: number) => call<void>('DELETE', `/products/${id}`),
  uploadImage: (image: Blob) => call<{ path: string }>('POST', '/images', image).then(({ path }) => path),
  saveCategory: (id: number | null, category: CategoryInput) => call<void>(id === null ? 'POST' : 'PUT', id === null ? '/categories' : `/categories/${id}`, category),
  orderCategories: (ids: number[]) => call<void>('PUT', '/categories/order', { ids }),
  deleteCategory: (id: number) => call<void>('DELETE', `/categories/${id}`),
  saveBrand: (id: number | null, brand: BrandInput) => call<void>(id === null ? 'POST' : 'PUT', id === null ? '/brands' : `/brands/${id}`, brand),
  deleteBrand: (id: number) => call<void>('DELETE', `/brands/${id}`),
  orders: (status: OrderStatus | '', page: number) => call<{ orders: OrderSummary[]; counts: Partial<Record<OrderStatus, number>> }>('GET', `/orders?status=${status}&page=${page}`),
  order: (id: number) => call<Order>('GET', `/orders/${id}`),
  quoteOrder: (id: number, prices: { position: number; price: number | null }[]) => call<Order>('PATCH', `/orders/${id}/prices`, { prices }),
  moveOrder: (id: number, status: OrderStatus) => call<Order>('PATCH', `/orders/${id}/status`, { status }),
  saveContent: (content: SiteContent) => call<void>('PUT', '/content', content),
  page: (slug: string) => call<TextPageInput>('GET', `/pages/${slug}`),
  savePage: (slug: string, page: TextPageInput) => call<void>('PUT', `/pages/${slug}`, page),
  signOut: () => call<void>('POST', '/logout'),
};
