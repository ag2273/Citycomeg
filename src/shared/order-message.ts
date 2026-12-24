import { money } from './format.ts';
import { texts, type Lang } from './i18n.ts';

export interface OrderDraft {
  name: string;
  phone: string;
  note: string;
  lines: { model: string; quantity: number; price: number | null }[];
}

export const provisionalTotal = (lines: OrderDraft['lines']): number =>
  lines.reduce((sum, line) => sum + (line.price ?? 0) * line.quantity, 0);

/** The Order Message: the exact WhatsApp text the shop receives, also shown to the Visitor before sending. */
export function orderMessage(order: OrderDraft, lang: Lang): string {
  const t = texts(lang);
  // A line that starts with a Model would align to the left in WhatsApp. This invisible mark keeps it with the Arabic text.
  const mark = lang === 'ar' ? '\u200f' : '';
  const lines = order.lines.map((line, index) => {
    const amount = line.price === null ? t.priceOnRequest : `${money(line.price * line.quantity)} ${t.currency}`;
    return `${mark}${index + 1}. ${line.model} × ${line.quantity} = ${amount}`;
  });
  return [
    `*${t.messageTitle}*`,
    `${t.messageName}: ${order.name.trim()}`,
    `${t.messagePhone}: ${order.phone.trim()}`,
    '',
    ...lines,
    '',
    ...(order.note.trim() ? [`${t.messageNote}: ${order.note.trim()}`] : []),
    `*${t.provisionalTotal}: ${money(provisionalTotal(order.lines))} ${t.currency}*`,
  ].join('\n');
}
