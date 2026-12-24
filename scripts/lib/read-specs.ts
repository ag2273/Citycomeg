import { htmlToText } from '../../src/shared/clean-html.ts';
import { SPEC_LABELS } from '../../src/shared/spec-labels.ts';

export interface Spec {
  label: string;
  value: string;
}

/** Other wordings of our labels used in the old descriptions. */
const WORDINGS: Record<string, string> = {
  'network interfaces': 'Interfaces',
  'device interfaces': 'Interfaces',
  interface: 'Interfaces',
  'max power consumption': 'Maximum power consumption',
  'mac address table size': 'MAC address table',
  'power input': 'Power supply',
  'max. power consumption': 'Maximum power consumption',
  'maximum power consumption': 'Maximum power consumption',
  'power source': 'Power supply',
  'disk speed (rpm)': 'Disk speed',
  dimension: 'Dimensions',
  'poe power budget': 'PoE budget',
  materials: 'Material',
  colors: 'Color',
  colour: 'Color',
};

const ARABIC = new Map(SPEC_LABELS.map(([ar, en]) => [en.toLowerCase(), ar]));
const ORDER = SPEC_LABELS.map(([ar]) => ar);

/**
 * Collects the specifications we have a translation for, written either as "Label: value" lines or as a heading above a short list.
 * A label with conflicting values is left out.
 */
export function readSpecs(html: string): Spec[] {
  const lines = readLines(html);
  const specs = [...lines, ...readLists(html).filter((spec) => !lines.some(({ label }) => label === spec.label))];
  return specs.sort((a, b) => ORDER.indexOf(a.label) - ORDER.indexOf(b.label));
}

function readLines(html: string): Spec[] {
  const found = new Map<string, Set<string>>();
  for (const match of html.matchAll(/<(?:strong|b)>([^<]{2,45}?)<\/(?:strong|b)>([^<\n]{2,110})(?=<|\n)/g)) {
    const [, rawLabel, rawValue] = match;
    if (!/:\s*$/.test(rawLabel!) && !/^\s*:/.test(rawValue!)) continue;
    const label = arabicLabel(htmlToText(rawLabel!).replace(/[:\s]+$/, ''));
    const value = htmlToText(rawValue!).replace(/^[:\s–-]+/, '');
    if (!label || value.length < 2 || (value.split('(').length !== value.split(')').length)) continue;
    found.set(label, (found.get(label) ?? new Set()).add(value));
  }
  return undisputed(found);
}

/** Longer lists describe features rather than give a value. */
const MAX_ITEMS = 3;
const MAX_LENGTH = 110;

function readLists(html: string): Spec[] {
  const found = new Map<string, Set<string>>();
  for (const [, heading, list] of html.matchAll(/<(?:strong|b|h[1-6])(?: [^>]*)?>([^<]{2,45})(?:<\/?(?:strong|b|p|em|h[1-6]|span|div|br)(?: [^>]*)?\/?>|\s|&nbsp;)+<ul[^>]*>([\s\S]*?)<\/ul>/g)) {
    const plain = htmlToText(heading!).replace(/[:\s]+$/, '').toLowerCase();
    let items = [...list!.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map(([, item]) => htmlToText(item!.replace(/&lt;br&gt;/g, ' ')).replace(/[.;\s]+$/, ''));
    // "Temperature" lists both operating and storage ranges.
    if (plain === 'temperature') items = items.flatMap((item) => /^operating:?\s*([^;]+?)(?:\s+storage.*)?$/i.exec(item)?.[1] ?? []);
    const label = arabicLabel(plain === 'temperature' ? 'operating temperature' : plain);
    const value = items.join(' / ');
    if (!label || !value || items.length > MAX_ITEMS || value.length > MAX_LENGTH) continue;
    found.set(label, (found.get(label) ?? new Set()).add(value));
  }
  return undisputed(found);
}

const undisputed = (found: Map<string, Set<string>>): Spec[] =>
  [...found].filter(([, values]) => values.size === 1).map(([label, values]) => ({ label, value: [...values][0]! }));

function arabicLabel(text: string): string | undefined {
  const plain = text.toLowerCase().replace(/^[\s•]+/, '').replace(/^dimensions.*$/, 'dimensions');
  return ARABIC.get((WORDINGS[plain] ?? plain).toLowerCase());
}
