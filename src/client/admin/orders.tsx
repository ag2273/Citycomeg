import { useEffect, useState } from 'preact/hooks';
import { money, readNumber } from '../../shared/format.ts';
import { ORDERS_PER_PAGE } from '../../shared/limits.ts';
import { whatsAppLink } from '../../shared/phone.ts';
import type { Order, OrderStatus, OrderSummary } from '../../shared/types.ts';
import { Icon, ModelTag } from '../../shared/ui.tsx';
import { server } from './api.ts';
import type { ViewProps } from './main.tsx';
import { Button, Confirm, messageOf, PageHead } from './parts.tsx';

const STATUS: Record<OrderStatus, string> = { new: 'جديد', confirmed: 'مؤكد', delivered: 'تم التسليم', cancelled: 'ملغى' };

const time = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Cairo' });

export function OrdersView({ reload, notify }: ViewProps) {
  const [status, setStatus] = useState<OrderStatus | ''>('');
  const [page, setPage] = useState(1);
  const [list, setList] = useState<{ orders: OrderSummary[]; counts: Partial<Record<OrderStatus, number>> }>();
  const [open, setOpen] = useState<Order>();

  const refresh = () => server.orders(status, page).then(setList, (error) => notify(messageOf(error), 'problem'));
  useEffect(() => void refresh(), [status, page]);
  const show = (id: number) => server.order(id).then(setOpen, (error) => notify(messageOf(error), 'problem'));
  const changed = (order: Order) => {
    setOpen(order);
    void refresh();
    // Confirming and cancelling change quantities in the catalogue too.
    void reload();
  };

  const counts = list?.counts ?? {};
  const all = Object.values(counts).reduce((sum, count) => sum + count, 0);
  const total = status ? (counts[status] ?? 0) : all;
  return (
    <>
      <PageHead title="الطلبات" note="تُسجَّل هنا كل سلة تُرسل عبر واتساب" />
      <div class="tabs">
        {(['', 'new', 'confirmed', 'delivered', 'cancelled'] as const).map((value) => (
          <button type="button" aria-pressed={value === status} onClick={() => { setStatus(value); setPage(1); }}><span>{value ? STATUS[value] : 'الكل'}</span><strong>{value ? (counts[value] ?? 0) : all}</strong></button>
        ))}
      </div>
      {!list ? <p class="loading">جارٍ التحميل</p> : !list.orders.length ? <p class="nothing">لا توجد طلبات هنا بعد</p> : (
        <div class="orders">
          <div>
            <table class="table order-list">
              <thead><tr><th scope="col">الطلب</th><th scope="col">العميل</th><th scope="col">الوقت</th><th scope="col">الإجمالي المبدئي</th><th scope="col">الحالة</th></tr></thead>
              <tbody>{list.orders.map((order) => (
                <tr class={order.id === open?.id ? 'chosen' : ''}>
                  <td><button type="button" class="link" aria-label={`فتح الطلب ${order.id}`} onClick={() => show(order.id)}>{order.id}</button></td>
                  <td>{order.customerName}</td><td>{time.format(new Date(order.createdAt))}</td><td>{money(order.provisionalTotal)} ج.م</td><td><Status status={order.status} /></td>
                </tr>
              ))}</tbody>
            </table>
            {total > ORDERS_PER_PAGE && <div class="pager"><span>صفحة {page}</span><div class="actions"><Button disabled={page === 1} onClick={() => setPage(page - 1)}>السابق</Button><Button disabled={page * ORDERS_PER_PAGE >= total} onClick={() => setPage(page + 1)}>التالي</Button></div></div>}
          </div>
          {open && <OrderDetails key={open.id} order={open} onChange={changed} notify={notify} />}
        </div>
      )}
    </>
  );
}

const Status = ({ status }: { status: OrderStatus }) => <span class={`status status-${status}`}>{STATUS[status]}</span>;

function OrderDetails({ order, onChange, notify }: { order: Order; onChange: (order: Order) => void; notify: ViewProps['notify'] }) {
  const [prices, setPrices] = useState(() => order.lines.map(({ price }) => (price === null ? '' : money(price))));
  const [busy, setBusy] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const editable = order.status === 'new' || order.status === 'confirmed';
  const read = (text: string) => (text.trim() ? readNumber(text) : null);
  const edited = order.lines.filter((line, index) => read(prices[index]!) !== line.price);
  const total = order.lines.reduce((sum, line, index) => sum + (read(prices[index]!) || 0) * line.quantity, 0);

  const totalName = prices.every((price) => price.trim()) ? 'الإجمالي' : 'الإجمالي المبدئي';

  const savePrices = async (): Promise<Order> => {
    if (!edited.length) return order;
    const changes = order.lines.map((line, index) => ({ position: line.position, price: read(prices[index]!) }));
    if (changes.some(({ price }) => price !== null && !(price > 0))) throw new Error('أحد الأسعار غير صحيح');
    return server.quoteOrder(order.id, changes);
  };
  const run = async (task: () => Promise<Order>, done: string) => {
    setBusy(true);
    try {
      onChange(await task());
      notify(done);
    } catch (error) {
      notify(messageOf(error), 'problem');
    }
    setBusy(false);
  };
  const move = (status: OrderStatus, done: string) => run(async () => { await savePrices(); return server.moveOrder(order.id, status); }, done);

  const reply = [
    `السلام عليكم ${order.customerName}، بخصوص طلبك من سيتي كوم رقم ${order.id}:`,
    '',
    ...order.lines.map((line, index) => {
      const price = read(prices[index]!);
      return `\u200f${index + 1}. ${line.model} × ${line.quantity} = ${price ? `${money(price * line.quantity)} ج.م` : 'سنؤكد لك السعر'}`;
    }),
    '',
    `*${totalName}: ${money(total)} ج.م*`,
  ].join('\n');

  return (
    <section class="panel order" aria-label="تفاصيل الطلب">
      <div class="order-head"><h2>طلب {order.id}</h2><Status status={order.status} /></div>
      <div class="order-customer"><strong>{order.customerName}</strong><a dir="ltr" href={`tel:${order.phone}`}>{order.phone}</a></div>
      {order.note && <p class="order-note">{order.note}</p>}
      <ul>
        {order.lines.map((line, index) => (
          <li>
            {line.image ? <img src={line.image} alt="" /> : <span class="no-image"><Icon name="image" /></span>}
            <ModelTag size="small">{line.model}</ModelTag><span>× {line.quantity}</span>
            <input type="text" inputMode="decimal" dir="ltr" aria-label={`سعر ${line.model}`} placeholder="السعر" disabled={!editable} value={prices[index]}
              onInput={(event) => { const { value } = event.currentTarget; setPrices((all) => all.map((price, at) => (at === index ? value : price))); }} />
          </li>
        ))}
      </ul>
      <div class="order-total"><span>{totalName}</span><strong>{Number.isNaN(total) ? '' : money(total)} ج.م</strong></div>
      {edited.length > 0 && <Button disabled={busy} onClick={() => run(savePrices, 'حُفظت الأسعار')}>حفظ الأسعار</Button>}
      <a class="button button-green" href={whatsAppLink(order.phone, reply)} target="_blank" rel="noopener"
        onClick={() => { if (edited.length) void run(savePrices, 'حُفظت الأسعار التي أرسلتها'); }}><Icon name="whatsapp" /><span>الرد على العميل عبر واتساب</span></a>
      {editable && (
        <div class="actions">
          {order.status === 'new' && <Button look="blue" icon="check" disabled={busy} onClick={() => move('confirmed', 'تأكد الطلب وخُصمت الكميات')}>تأكيد الطلب</Button>}
          {order.status === 'confirmed' && <Button look="blue" icon="check" disabled={busy} onClick={() => move('delivered', 'سُجّل تسليم الطلب')}>تم التسليم</Button>}
          <Button icon="close" disabled={busy} onClick={() => setCancelling(true)}>إلغاء الطلب</Button>
        </div>
      )}
      {order.status === 'new' && <p class="hint">عند تأكيد الطلب، تُخصم الكميات من المخزون تلقائيًا</p>}
      {cancelling && <Confirm title={`إلغاء الطلب ${order.id}`} text={order.status === 'confirmed' ? 'ستعود الكميات المخصومة إلى المخزون. لا يمكن الرجوع عن الإلغاء.' : 'لا يمكن الرجوع عن الإلغاء.'} action="إلغاء الطلب"
        onConfirm={() => run(() => server.moveOrder(order.id, 'cancelled'), 'أُلغي الطلب')} onClose={() => setCancelling(false)} />}
    </section>
  );
}
