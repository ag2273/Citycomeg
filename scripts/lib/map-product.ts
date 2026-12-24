/** Turns one product, as pulled from the old WooCommerce site, into a catalogue Product. */

import { plainSlug } from '../../src/shared/slug.ts';
import type { Management } from '../../src/shared/types.ts';

export interface SourceProduct {
  id: number;
  name: string;
  slug: string;
  brands: string[];
  price: number | null;
  regular_price: number | null;
  in_stock: boolean;
  stock_quantity: number | null;
}

export interface MappedProduct {
  id: number;
  slug: string;
  model: string;
  nameAr: string | null;
  nameEn: string;
  brand: string | null;
  price: number | null;
  listPrice: number | null;
  stock: number | null;
  ports: number | null;
  poe: boolean;
  management: Management | null;
}

/** Every spelling of a Brand found in the source, mapped to the one we publish. */
const BRANDS: [RegExp, string][] = [
  [/d-?link/i, 'D-Link'],
  [/tp-?\s?link/i, 'TP-Link'],
  [/grand\s?stream/i, 'Grandstream'],
  [/prolink/i, 'Prolink'],
  [/hdplus/i, 'HDPLUS'],
  [/zkteco/i, 'ZKTeco'],
  [/cisco/i, 'Cisco'],
  [/aruba/i, 'Aruba'],
  [/mercusys/i, 'Mercusys'],
  [/kingston(?: technology)?/i, 'Kingston'],
  [/huawei/i, 'Huawei'],
  [/edimax/i, 'Edimax'],
  [/link\s?basic/i, 'LinkBasic'],
  [/prorack/i, 'PRORACK'],
  [/mikr?otik/i, 'MikroTik'],
  [/u\s?green/i, 'UGREEN'],
  [/tenda/i, 'Tenda'],
  [/ruijie/i, 'Ruijie'],
  [/premium-?\s?line/i, 'Premium-Line'],
  [/qnap/i, 'QNAP'],
  [/ubiquiti/i, 'Ubiquiti'],
  [/\bapc\b/i, 'APC'],
  [/\bwd\b|western digital/i, 'WD'],
  [/tapo/i, 'Tapo'],
];

export function mapProduct(source: SourceProduct): MappedProduct {
  const name = tidy(source.name);
  const brand = canonicalBrand(source.brands[0] ?? '') ?? canonicalBrand(name) ?? source.brands[0] ?? null;
  const { model, rest } = splitModel(name);
  const nameEn = (brand ? withCanonicalBrand(rest, brand) : rest).replace(/\s+/g, ' ').replace(/^(\w+) \1\b/, '$1');
  const isSwitch = /switch/i.test(name) && !/kvm|dip switch|switching power/i.test(name.replace(/with dip switch/i, ''));
  const ports = isSwitch ? portCount(name) : null;

  return {
    id: source.id,
    slug: plainSlug(decodeURIComponent(source.slug)),
    model,
    nameAr: arabicName(nameEn, brand, model, ports),
    nameEn: nameEn || name,
    brand,
    price: source.price,
    listPrice: source.price && source.regular_price && source.regular_price > source.price ? source.regular_price : null,
    stock: source.in_stock ? positiveOrNull(source.stock_quantity) : 0,
    ports,
    poe: isSwitch && /poe/i.test(name),
    management: isSwitch ? managementOf(name) : null,
  };
}

function positiveOrNull(quantity: number | null): number | null {
  return quantity !== null && quantity > 0 ? quantity : null;
}

function tidy(text: string): string {
  return text
    .replace(/[\u00ad\u200b-\u200f\u2060\ufeff]/g, '')
    .replace(/[\u2010-\u2012]/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/\s+,\s*|,(?=[a-z])/gi, ', ')
    .trim();
}

function canonicalBrand(text: string): string | null {
  return BRANDS.find(([spelling]) => spelling.test(text))?.[1] ?? null;
}

function withCanonicalBrand(text: string, brand: string): string {
  const spelling = BRANDS.find(([, name]) => name === brand)?.[0];
  if (!spelling) return text;
  // Some names glue the brand to the next word: "TP-link18-Port".
  return text.replace(new RegExp(`${spelling.source}(?=[\\w])`, 'i'), `${brand} `).replace(spelling, brand);
}

/** Families whose Model is written as two words, such as "Deco M5" or "Tapo C110". */
const FAMILY = /^(?:archer|deco|tapo|covr|omada)$/i;

function splitModel(name: string): { model: string; rest: string } {
  const words = name.split(' ');
  const clean = (word: string) => word.replace(/[,|]+$/, '');
  let start = 0;
  if (!FAMILY.test(words[0]!) || !/\d/.test(words[1] ?? '')) {
    const firstWithDigit = /^\d{4,}$/.test(words[0]!) ? 0 : words.findIndex((word) => looksLikeModel(clean(word)));
    start = firstWithDigit === -1 ? 0 : firstWithDigit;
  }

  let end = start + 1;
  if (start === 0 && FAMILY.test(words[0]!) && /\d/.test(words[1] ?? '')) end = 2;
  // Suffixes that tell two models apart: "UB500 Plus", "EAP620 HD", "Archer T2U Nano", "Tapo C425 KIT".
  while (words[end] && /^(?:plus|hd|nano|kit|v\d[\d.]*)$/i.test(clean(words[end]!)) && !/,$/.test(words[end - 1]!)) end++;

  const model = clean(words.slice(start, end).join(' ')).replace(/^tapo (.*)$/i, (_, code) => `Tapo ${code.toUpperCase()}`).replace(/^wd\S+$/, (code) => code.toUpperCase());
  const rest = [...words.slice(0, start), ...words.slice(end)].join(' ').replace(/^[\s,|–-]+/, '');
  return { model, rest };
}

function looksLikeModel(word: string): boolean {
  return /^[A-Z]*[A-Z\d][\w/+().-]*$/i.test(word) && /\d|^[A-Z]{2,}[-\d]/.test(word) && !/^\d+(?:-?port|u|gb|tb|mbps)?$/i.test(word);
}

function portCount(name: string): number | null {
  if (/\d+\s*\/\s*\d+-port/i.test(name)) return null;
  const bySpeed = /(\d+)\s*[x×]?\s*(?:10 )?10\/100/i.exec(name);
  const byWord = /(?<![RJ\d/])(\d+)\s*[-×x]?\s*(?:gigabit |copper |sfp |poe )?-?\s?ports?\b/i.exec(name);
  const matches = [bySpeed, byWord].filter((match) => match !== null).sort((a, b) => a.index - b.index);
  return matches.length ? Number(matches[0]![1]) : null;
}

function managementOf(name: string): Management | null {
  if (/unman+a?ged/i.test(name)) return 'unmanaged';
  if (/smart/i.test(name)) return 'smart';
  if (/managed|management|layer 3|\bl3\b/i.test(name)) return 'managed';
  if (/desktop/i.test(name)) return 'unmanaged';
  return null;
}

/** What a Product is, in Arabic. First match wins, so specific kinds come before general ones. */
const KINDS: [RegExp, string | null][] = [
  [/power adapt|mounting kit|base station|splitter/i, null],
  [/kvm/i, 'محول KVM'],
  [/media converter/i, 'محول ألياف ضوئية'],
  [/transceiver|sfp\+? module|mini-?gbic/i, 'وحدة ألياف ضوئية SFP'],
  [/expansion module|extension module/i, 'وحدة توسعة'],
  [/network-attached|\bnas\b/i, 'وحدة تخزين شبكية NAS'],
  [/whole home|mesh (?:wi-?fi )?system/i, 'نظام واي فاي منزلي'],
  [/range extender|wi-?fi extender/i, 'مقوي إشارة واي فاي'],
  [/access point/i, 'نقطة وصول لاسلكية'],
  [/video phone/i, 'هاتف فيديو IP'],
  [/ip phone|sip .*phone/i, 'هاتف IP'],
  [/ip ?pbx/i, 'سنترال IP'],
  [/camera/i, 'كاميرا مراقبة'],
  [/patch panel/i, 'لوحة توزيع كابلات'],
  [/patch cord/i, 'كابل توصيل شبكات'],
  [/\brack\b(?!mount)/i, 'راك'],
  [/usb.*hub|\bhub\b/i, 'موزع USB'],
  [/pci-?(?:e| express|-?bus)/i, 'كارت شبكة PCI'],
  [/(?:wi-?fi|wireless).*usb.*adapt[eo]r/i, 'محول واي فاي USB'],
  [/bluetooth/i, 'محول بلوتوث USB'],
  [/usb.*ethernet|ethernet.*usb/i, 'محول USB إلى شبكة'],
  [/poe.*injector|poe adapt/i, 'حاقن طاقة PoE'],
  [/hard (?:drive|disk)|\bhdd\b/i, 'قرص صلب'],
  [/micro ?sd|memory card/i, 'بطاقة ذاكرة'],
  [/fingerprint|time attendance/i, 'جهاز بصمة'],
  [/switch/i, 'سويتش'],
  [/router|modem/i, 'راوتر'],
  [/gateway/i, 'بوابة شبكات'],
  [/keystone|toolless connection/i, 'وحدة توصيل Keystone'],
  [/modular plug(?!.*crimp)/i, 'وصلات شبكة RJ45'],
  [/faceplate|face plate/i, 'واجهة مخرج شبكة'],
  [/back box/i, 'علبة مخرج شبكة'],
  [/hdmi.*cable/i, 'كابل HDMI'],
  [/velcro|cable (?:tie|management|tester|stripper)/i, 'أداة تنظيم وصيانة كابلات'],
  [/cable|\bcat\.? ?(?:5e|6a?)\b.*(?:roll|awg)/i, 'كابل شبكات'],
];

function arabicName(nameEn: string, brand: string | null, model: string, ports: number | null): string | null {
  const kind = KINDS.find(([pattern]) => pattern.test(nameEn))?.[1];
  if (!kind || !brand) return null;
  if (kind === 'سويتش' && ports) {
    const gigabit = /gigabit|1000/i.test(nameEn) ? ' جيجابت' : '';
    return `سويتش ${brand}${gigabit} ${ports} ${ports > 10 ? 'منفذًا' : 'منافذ'}`;
  }
  return model.startsWith(brand) ? `${kind} ${model}` : `${kind} ${brand} ${model}`;
}
