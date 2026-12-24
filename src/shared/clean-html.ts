/**
 * Rebuilds HTML from a short list of harmless tags, dropping every attribute except safe link targets.
 * The output is always well formed, so stored text can never break the page around it.
 */
const ALLOWED = new Set(['p', 'br', 'strong', 'em', 'ul', 'ol', 'li', 'h3', 'h4', 'table', 'thead', 'tbody', 'tr', 'td', 'th', 'a', 'sup', 'hr']);
const RENAMED: Record<string, string> = { b: 'strong', i: 'em', h1: 'h3', h2: 'h3', h5: 'h4', h6: 'h4', div: 'p' };
const VOID = new Set(['br', 'hr']);
/** A paragraph ends where any of these begins. */
const BLOCKS = new Set(['p', 'ul', 'ol', 'h3', 'h4', 'table', 'hr']);

export function cleanHtml(html: string): string {
  const source = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|iframe|object|svg|template|noscript|title)\b[\s\S]*?(?:<\/\1\s*>|$)/gi, '');
  const open: string[] = [];
  let out = '';

  const closeTo = (tag: string) => {
    while (open.length) {
      const last = open.pop()!;
      out += `</${last}>`;
      if (last === tag) return;
    }
  };

  for (const token of source.match(/<\/?[a-z][^>]*>|[^<]+|</gi) ?? []) {
    const tagMatch = /^<(\/?)([a-z][a-z0-9]*)([^>]*)>$/i.exec(token);
    if (!tagMatch) {
      out += escapeText(token);
      continue;
    }
    const [, slash, rawName, attributes] = tagMatch;
    const lower = rawName!.toLowerCase();
    const tag = RENAMED[lower] ?? lower;
    if (!ALLOWED.has(tag)) continue;
    if (VOID.has(tag)) {
      out += `<${tag}>`;
    } else if (slash) {
      if (open.includes(tag)) closeTo(tag);
    } else {
      if (BLOCKS.has(tag) && open.includes('p')) closeTo('p');
      out += tag === 'a' ? openLink(attributes!) : `<${tag}>`;
      open.push(tag);
    }
  }
  while (open.length) out += `</${open.pop()}>`;
  return dropEmpty(out).trim();
}

function openLink(attributes: string): string {
  const href = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(attributes);
  const target = (href?.[1] ?? href?.[2] ?? '').trim();
  return /^(?:https?:\/\/|mailto:|tel:|\/(?!\/))/i.test(target) ? `<a href="${target.replace(/"/g, '&quot;').replace(/</g, '&lt;')}" rel="noopener">` : '<a>';
}

function escapeText(text: string): string {
  return text.replace(/&(?!#?\w+;)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function dropEmpty(html: string): string {
  let previous;
  do {
    previous = html;
    html = html.replace(/<(p|strong|em|ul|ol|li|h3|h4|a)(?: [^>]*)?>(?:\s|&nbsp;|\u00a0|<br>)*<\/\1>/g, '');
  } while (html !== previous);
  return html.replace(/\n{2,}/g, '\n');
}

export function htmlToText(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/\s+/g, ' ')
    .trim();
}
