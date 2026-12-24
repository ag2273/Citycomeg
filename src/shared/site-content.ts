import type { Lang } from './i18n.ts';

type Bilingual = Record<Lang, string>;

/** Texts and contact details that an Admin edits under "واجهة الموقع". */
export interface SiteContent {
  homeTitle: Bilingual;
  homeText: Bilingual;
  /** Products in the rack at the top of the home page. */
  showcase: number[];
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
