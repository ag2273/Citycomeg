export const MANAGEMENT = ['unmanaged', 'smart', 'managed'] as const;
export type Management = (typeof MANAGEMENT)[number];

export interface Spec {
  label: string;
  value: string;
}

export interface Brand {
  id: number;
  name: string;
  logo: string | null;
}

export interface Category {
  id: number;
  slug: string;
  nameAr: string;
  nameEn: string;
  image: string | null;
  hidden: boolean;
}

/** Few enough left to warn about. A sold-out Product is not "low". */
export const isLowStock = ({ stock, lowStockAt }: Pick<ProductSummary, 'stock' | 'lowStockAt'>): boolean => stock !== null && stock > 0 && stock <= lowStockAt;

/** What lists and cards need. The long texts are only read for a Product's own page. */
export interface ProductSummary {
  id: number;
  slug: string;
  model: string;
  nameAr: string | null;
  nameEn: string;
  brandId: number | null;
  /** null means Price on Request. */
  price: number | null;
  listPrice: number | null;
  /** null means Untracked Stock, 0 means sold out. */
  stock: number | null;
  lowStockAt: number;
  ports: number | null;
  poe: boolean;
  management: Management | null;
  hidden: boolean;
  featured: boolean;
  createdAt: string;
  image: string | null;
  categoryIds: number[];
}

export interface Product extends ProductSummary {
  images: string[];
  specs: Spec[];
  description: string;
}

export type OrderStatus = 'new' | 'confirmed' | 'delivered' | 'cancelled';

export interface OrderSummary {
  id: number;
  customerName: string;
  phone: string;
  status: OrderStatus;
  createdAt: string;
  provisionalTotal: number;
}

export interface OrderLine {
  position: number;
  productId: number | null;
  model: string;
  image: string | null;
  quantity: number;
  price: number | null;
}

export interface Order extends OrderSummary {
  note: string;
  lines: OrderLine[];
}
