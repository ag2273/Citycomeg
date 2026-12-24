import type { Lang } from './i18n.ts';

export type Bilingual = Record<Lang, string>;

export const SLIDE_KINDS = ['picture', 'offers', 'newest'] as const;
export const SLIDE_COLORS = ['blue', 'yellow', 'ink', 'white'] as const;

/** One page of the Banner. */
export interface Slide {
  kind: (typeof SLIDE_KINDS)[number];
  /** The short name on the button that opens this Slide. */
  label: Bilingual;
  title: Bilingual;
  text: Bilingual;
  button: Bilingual;
  /** An address on this site without the language, such as /shop, or a full https address. */
  link: string;
  color: (typeof SLIDE_COLORS)[number];
  /** Picture Slides only. */
  image: string | null;
  mobileImage: string | null;
  showBrands: boolean;
  /** Offers and newest Slides only. Empty means the shop picks them itself. */
  products: number[];
  hidden: boolean;
}

export interface Banner {
  /** How long each Slide stays before the next one. */
  seconds: number;
  slides: Slide[];
}

/** What the home page shows until an Admin saves a Banner. */
export const STARTING_BANNER: Banner = {
  seconds: 5,
  slides: [
    {
      kind: 'picture', color: 'blue', image: '/brand/banner.webp', mobileImage: null, showBrands: true, products: [], hidden: false, link: '/shop',
      label: { ar: 'سيتي كوم', en: 'City Com' },
      title: { ar: 'كل أجهزة شبكتك، من الكابل إلى السحابة', en: 'Everything for your network, from cable to cloud' },
      text: { ar: 'منتجات أصلية بأسعار الجملة. اجمع طلبك في السلة وأرسله إلينا عبر واتساب.', en: 'Genuine products at wholesale prices. Fill your cart and send it to us on WhatsApp.' },
      button: { ar: 'تصفح المنتجات', en: 'Browse products' },
    },
    {
      kind: 'offers', color: 'yellow', image: null, mobileImage: null, showBrands: false, products: [], hidden: false, link: '/shop?sale=1',
      label: { ar: 'أعلى الخصومات', en: 'Top offers' },
      title: { ar: 'أعلى الخصومات الآن', en: 'Our biggest discounts now' },
      text: { ar: '', en: '' },
      button: { ar: 'كل العروض', en: 'All offers' },
    },
    {
      kind: 'newest', color: 'ink', image: null, mobileImage: null, showBrands: false, products: [], hidden: false, link: '/shop',
      label: { ar: 'أحدث المنتجات', en: 'New arrivals' },
      title: { ar: 'أحدث ما وصل إلى المتجر', en: 'Just arrived in the shop' },
      text: { ar: 'منتجات أُضيفت حديثًا إلى المتجر.', en: 'The latest products added to the shop.' },
      button: { ar: 'تصفح الأحدث', en: 'Browse new products' },
    },
  ],
};

/** Texts and contact details that an Admin edits under "واجهة الموقع". */
export interface SiteContent {
  /** The home page's title and description in search results. */
  homeTitle: Bilingual;
  homeText: Bilingual;
  banner: Banner;
  priceNotice: Bilingual;
  /** Egyptian mobile number that receives Orders, as dialled locally. */
  whatsapp: string;
  mobile: string;
  landline: string;
  email: string;
  hours: Bilingual;
  office: Bilingual;
  showroom: Bilingual;
  facebook: string;
  instagram: string;
  linkedin: string;
  youtube: string;
}
