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

type Editable = Omit<Product, 'id' | 'slug' | 'createdAt' | 'image'>;
type Shared = 'price' | 'listPrice' | 'stock';
/** Price, List Price and stock are left out when the Admin did not change them, because Orders and other Admins change them too. */
export type ProductInput = Omit<Editable, Shared> & Partial<Pick<Editable, Shared>>;

export interface TextPageInput {
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
}
