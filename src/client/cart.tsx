import { render } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { money, readNumber } from '../shared/format.ts';
import { href, texts, type Lang } from '../shared/i18n.ts';
import { orderMessage, provisionalTotal } from '../shared/order-message.ts';
import { internationalPhone, whatsAppLink } from '../shared/phone.ts';
import type { ProductSummary } from '../shared/types.ts';
import { Icon, ModelTag } from '../shared/ui.tsx';
import { emptyCart, readCart, setQuantity } from './cart-store.ts';

type CartProduct = Pick<ProductSummary, 'id' | 'slug' | 'model' | 'nameEn' | 'price' | 'stock' | 'image'>;

const root = document.getElementById('cart')!;
const lang = document.documentElement.lang as Lang;
const t = texts(lang);
const DETAILS_KEY = 'citycom-details';

/** The last Order recorded from this page, so pressing send twice does not record it twice. */
let recorded = '';

function savedDetails(): { name: string; phone: string } {
  try {
    const { name = '', phone = '' } = JSON.parse(localStorage.getItem(DETAILS_KEY) ?? '{}');
    return { name: String(name), phone: String(phone) };
  } catch {
    return { name: '', phone: '' };
  }
}

function Cart() {
  const [items, setItems] = useState(readCart);
  const [products, setProducts] = useState<Map<number, CartProduct>>();
  /** Models taken out because they sold out. Empty when they were withdrawn from the shop altogether. */
  const [removed, setRemoved] = useState<string[]>();
  const [failed, setFailed] = useState(false);
  const [details, setDetails] = useState(() => ({ ...savedDetails(), note: '' }));
  const [checked, setChecked] = useState(false);
  const [sentLink, setSentLink] = useState('');

  const load = async () => {
    setFailed(false);
    try {
      const ids = readCart().map((item) => item.id);
      const response = await fetch(`/api/products?ids=${ids.join()}`);
      if (!response.ok) throw new Error(String(response.status));
      const list: CartProduct[] = await response.json();
      const found = new Map(list.map((product) => [product.id, product]));
      // Products removed from the shop, or sold out since, cannot be ordered.
      const unavailable = ids.filter((id) => !found.has(id) || found.get(id)!.stock === 0);
      for (const id of unavailable) setQuantity(id, 0);
      if (unavailable.length) setRemoved(unavailable.flatMap((id) => found.get(id)?.model ?? []));
      setProducts(found);
      setItems(readCart());
    } catch {
      setFailed(true);
    }
  };
  useEffect(() => void load(), []);

  const lines = useMemo(
    () => items.flatMap((item) => {
      const product = products?.get(item.id);
      return product ? [{ ...item, product, model: product.model, price: product.price }] : [];
    }),
    [items, products],
  );

  if (failed) return <><h1>{t.cartTitle}</h1><div class="empty"><p>{t.cartLoadFailed}</p><button type="button" class="button button-blue" onClick={load}>{t.retry}</button></div></>;
  if (!products) return <><h1>{t.cartTitle}</h1><p>{t.cartLoading}</p></>;

  const change = (id: number, quantity: number) => {
    setQuantity(id, quantity);
    setItems(readCart());
  };
  const message = orderMessage({ ...details, lines }, lang);

  if (sentLink) {
    return (
      <section class="panel sent">
        <span class="sent-mark"><Icon name="check" size={30} /></span>
        <h1 tabIndex={-1} ref={(heading) => heading?.focus()}>{t.sentTitle}</h1>
        <p>{t.sentText}</p>
        <Message text={message} />
        <a class="ask" href={sentLink}><Icon name="whatsapp" /><span>{t.openAgain}</span></a>
        <div class="actions">
          <button type="button" class="button button-light" onClick={() => setSentLink('')}>{t.backToCart}</button>
          <button type="button" class="button button-light" onClick={() => { emptyCart(); setItems([]); setSentLink(''); }}>{t.emptyCart}</button>
        </div>
      </section>
    );
  }

  const notice = removed && <p class="cart-notice" role="status">{t.noLongerAvailable}{removed.length > 0 && <>: <bdi dir="ltr">{removed.join(', ')}</bdi></>}</p>;

  if (!lines.length) {
    return <><h1>{t.cartTitle}</h1>{notice}<div class="empty"><p>{t.cartEmpty}</p><a class="button button-blue" href={href(lang, '/shop')}>{t.browse}</a></div></>;
  }

  const nameError = details.name.trim() ? '' : t.nameMissing;
  const phoneError = internationalPhone(details.phone) ? '' : t.phoneInvalid;

  const send = (event: SubmitEvent) => {
    event.preventDefault();
    setChecked(true);
    if (nameError || phoneError) {
      (event.currentTarget as HTMLFormElement).querySelector<HTMLInputElement>(nameError ? '[name=name]' : '[name=phone]')!.focus();
      return;
    }
    const link = whatsAppLink(root.dataset.whatsapp!, message);
    // Open WhatsApp first: browsers only allow it directly after the press, and it must not depend on the recording below.
    const opened = window.open(link, '_blank');
    if (opened) opened.opener = null;
    if (recorded !== message) {
      recorded = message;
      fetch('/api/orders', {
        method: 'POST',
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...details, items: items.map(({ id, quantity }) => ({ id, quantity })) }),
      }).then((response) => { if (!response.ok) recorded = ''; }).catch(() => { recorded = ''; });
    }
    try {
      localStorage.setItem(DETAILS_KEY, JSON.stringify({ name: details.name, phone: details.phone }));
    } catch { /* Storage may be refused; nothing depends on it. */ }
    setSentLink(link);
    scrollTo(0, 0);
    if (!opened) location.href = link;
  };

  const field = (name: 'name' | 'phone', label: string, error: string, extra: Record<string, string>) => (
    <label class="field">
      <span>{label}</span>
      <input name={name} value={details[name]} {...extra} aria-invalid={checked && !!error} aria-describedby={checked && error ? `${name}-error` : undefined}
        onInput={(event) => setDetails({ ...details, [name]: event.currentTarget.value })} />
      {checked && error && <span class="field-error" id={`${name}-error`}>{error}</span>}
    </label>
  );

  return (
    <>
      <h1>{t.cartTitle}</h1>
      {notice}
      <form class="cart" noValidate onSubmit={send}>
        <section class="panel cart-items" aria-label={t.products}>
          <ul>
            {lines.map(({ id, quantity, product }) => (
              <li>
                <a href={href(lang, `/product/${product.slug}`)} class="cart-image" tabIndex={-1} aria-hidden="true">{product.image ? <img src={product.image} alt="" /> : <Icon name="image" size={32} />}</a>
                <div class="cart-product">
                  <a href={href(lang, `/product/${product.slug}`)}><ModelTag>{product.model}</ModelTag></a>
                  <span dir="ltr">{product.nameEn}</span>
                  <span>{product.price === null ? t.priceOnRequest : `${money(product.price)} ${t.currency} ${t.perPiece}`}</span>
                </div>
                <div class="stepper stepper-small">
                  <button type="button" aria-label={`${t.increase}: ${product.model}`} onClick={() => change(id, quantity + 1)}><Icon name="plus" /></button>
                  <input type="text" inputMode="numeric" aria-label={`${t.quantity}: ${product.model}`} value={quantity}
                    onChange={(event) => {
                      const typed = Math.trunc(readNumber(event.currentTarget.value));
                      if (typed > 0) change(id, typed);
                      event.currentTarget.value = String(readCart().find((item) => item.id === id)?.quantity ?? quantity);
                    }} />
                  <button type="button" aria-label={`${t.decrease}: ${product.model}`} disabled={quantity === 1} onClick={() => change(id, quantity - 1)}><Icon name="minus" /></button>
                </div>
                <strong class="cart-amount">{product.price === null ? t.willConfirm : `${money(product.price * quantity)} ${t.currency}`}</strong>
                <button type="button" class="icon-button cart-remove" aria-label={`${t.remove}: ${product.model}`} onClick={() => change(id, 0)}><Icon name="trash" /></button>
              </li>
            ))}
          </ul>
          <div class="cart-total"><span>{t.provisionalTotal}</span><strong>{money(provisionalTotal(lines))} {t.currency}</strong></div>
          {lines.some((line) => line.price === null) && <p class="cart-hint">{t.excludesOnRequest}</p>}
        </section>
        <div class="cart-side">
          <section class="panel">
            <h2>{t.yourDetails}</h2>
            {field('name', t.nameField, nameError, { autocomplete: 'name', maxlength: '100' })}
            {field('phone', t.phoneField, phoneError, { autocomplete: 'tel', type: 'tel', dir: 'ltr', maxlength: '30', placeholder: '01012345678' })}
            <label class="field"><span>{t.noteField}</span>
              <textarea name="note" rows={2} maxLength={1000} placeholder={t.notePlaceholder} value={details.note} onInput={(event) => setDetails({ ...details, note: event.currentTarget.value })} />
            </label>
          </section>
          <section class="panel">
            <h2>{t.messagePreview}</h2>
            <Message text={message} />
            <button type="submit" class="button button-green"><Icon name="whatsapp" /><span>{t.send}</span></button>
          </section>
        </div>
      </form>
    </>
  );
}

/** Shows the Order Message the way WhatsApp does, where *stars* mean bold. */
function Message({ text }: { text: string }) {
  return (
    <div class="message"><div>{text.split('\n').map((line) => <p dir={lang === 'ar' ? 'rtl' : 'ltr'}>{/^\*.*\*$/.test(line) ? <strong>{line.slice(1, -1)}</strong> : line || '\u00a0'}</p>)}</div></div>
  );
}

root.replaceChildren();
render(<Cart />, root);
