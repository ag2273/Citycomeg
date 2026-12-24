import type { SiteContent } from './site-content.ts';
import type { Brand, Category, Product, ProductSummary } from './types.ts';

/** What the admin app loads when it starts. */
export interface AdminCatalogue {
  products: ProductSummary[];
  categories: Category[];
  brands: Brand[];
  content: SiteContent;
  newOrders: number;
}

/** A quick edit from the Product list. A missing field stays as it is; null clears it. */
export interface ProductChange {
  id: number;
  price?: number | null;
  listPrice?: number | null;
  stock?: number | null;
  hidden?: boolean;
}

export type ProductInput = Omit<Product, 'id' | 'slug' | 'createdAt' | 'image'>;

export interface TextPageInput {
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
}
