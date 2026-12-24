import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ProductChange } from '../../shared/admin-types.ts';
import { money, readNumber, westernDigits } from '../../shared/format.ts';
import { searchProducts } from '../../shared/search.ts';
import { exportRow, HEADERS, readSheet, type Cell, type SheetReading } from '../../shared/spreadsheet.ts';
import { isLowStock, type ProductSummary } from '../../shared/types.ts';
import { Icon, ModelTag } from '../../shared/ui.tsx';
import { server } from './api.ts';
import type { ViewProps } from './main.tsx';
import { Button, Dialog, messageOf, PageHead, Switch } from './parts.tsx';
import { unsaved } from './unsaved.ts';

const PAGE = 50;

/** What was typed into a row and not saved yet. Numbers stay as typed until saving. */
interface RowEdit {
  price?: string;
  listPrice?: string;
  stock?: string;
  hidden?: boolean;
}
type NumberField = 'price' | 'listPrice' | 'stock';

const shown = (value: number | null) => (value === null ? '' : money(value));

function parse(field: NumberField, typed: string): number | null | undefined {
  if (!typed.trim()) return null;
  const value = readNumber(typed);
  return (field === 'stock' ? Number.isInteger(value) && value >= 0 : value > 0) ? value : undefined;
}

const FILTERS: { name: string; test: (product: ProductSummary) => boolean }[] = [
  { name: 'الكل', test: () => true },
  { name: 'بلا سعر', test: (product) => product.price === null },
  { name: 'قارب النفاد', test: isLowStock },
  { name: 'نفد', test: (product) => product.stock === 0 },
  { name: 'بلا صورة', test: (product) => !product.image },
  { name: 'مخفي', test: (product) => product.hidden },
];

export function ProductsView({ catalogue, reload, notify }: ViewProps) {
  const [filter, setFilter] = useState(0);
  const [onlyChanged, setOnlyChanged] = useState(false);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(0);
  const [brand, setBrand] = useState(0);
  const [page, setPage] = useState(1);
  const [edits, setEdits] = useState<Record<number, RowEdit>>({});
  const [chosen, setChosen] = useState<ReadonlySet<number>>(new Set());
  const [percent, setPercent] = useState('');
  const [sheet, setSheet] = useState<SheetReading>();
  const [saving, setSaving] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  const byId = useMemo(() => new Map(catalogue.products.map((product) => [product.id, product])), [catalogue]);
  const inSection = useMemo(
    () => searchProducts(
      catalogue.products.filter((product) => (!category || product.categoryIds.includes(category)) && (!brand || product.brandId === brand)),
      query,
    ),
    [catalogue, query, category, brand],
  );
  const reviewing = onlyChanged && Object.keys(edits).length > 0;
  const found = reviewing ? catalogue.products.filter(({ id }) => id in edits) : inSection.filter(FILTERS[filter]!.test);
  const pageCount = Math.max(1, Math.ceil(found.length / PAGE));
  const current = Math.min(page, pageCount);
  const rows = found.slice((current - 1) * PAGE, current * PAGE);

  const { changes, problems } = useMemo(() => {
    const changes: ProductChange[] = [];
    const problems = new Map<string, string>();
    for (const [id, edit] of Object.entries(edits)) {
      const product = byId.get(Number(id));
      if (!product) continue;
      const change: ProductChange = { id: product.id };
      for (const field of ['price', 'listPrice', 'stock'] as const) {
        const typed = edit[field];
        if (typed === undefined) continue;
        const value = parse(field, typed);
        if (value === undefined) problems.set(`${product.id}:${field}`, product.model);
        else if (value !== product[field]) change[field] = value;
      }
      const price = change.price === undefined ? product.price : change.price;
      const listPrice = change.listPrice === undefined ? product.listPrice : change.listPrice;
      if (listPrice !== null && (price === null || listPrice <= price)) problems.set(`${product.id}:listPrice`, product.model);
      if (edit.hidden !== undefined && edit.hidden !== product.hidden) change.hidden = edit.hidden;
      if (Object.keys(change).length > 1) changes.push(change);
    }
    return { changes, problems };
  }, [edits, byId]);
  const pending = changes.length > 0 || problems.size > 0;
  useLayoutEffect(() => { unsaved.any = pending; }, [pending]);

  const edit = (id: number, change: RowEdit) => setEdits((all) => ({ ...all, [id]: { ...all[id], ...change } }));
  const choose = (ids: number[], on: boolean) => setChosen((all) => { const next = new Set(all); for (const id of ids) on ? next.add(id) : next.delete(id); return next; });
  const typedValue = (product: ProductSummary, field: NumberField) => edits[product.id]?.[field] ?? shown(product[field]);
  const narrow = (change: () => void) => { change(); setOnlyChanged(false); setPage(1); };

  const changePrices = () => {
    const rate = Number(westernDigits(percent).replace('%', '').trim() || NaN);
    if (!Number.isFinite(rate) || rate <= -100 || rate > 500) return notify('اكتب نسبة صحيحة، مثل 5 أو -5', 'problem');
    let skipped = 0;
    setEdits((all) => {
      const next = { ...all };
      for (const id of chosen) {
        const product = byId.get(id);
        if (!product) continue;
        const updated: RowEdit = { ...next[id] };
        for (const field of ['price', 'listPrice'] as const) {
          const value = parse(field, updated[field] ?? shown(product[field]));
          if (value) updated[field] = money(Math.max(1, Math.round(value * (1 + rate / 100))));
          else if (field === 'price') skipped++;
        }
        next[id] = updated;
      }
      return next;
    });
    notify(`عُدّلت الأسعار بنسبة ${rate}%. راجعها ثم اضغط «حفظ ونشر»${skipped ? `. ${skipped} بلا سعر لم تتغير` : ''}`);
  };

  const save = async () => {
    if (problems.size) {
      setOnlyChanged(true);
      return notify(`قيم غير صحيحة في: ${[...new Set(problems.values())].slice(0, 5).join('، ')}. السعر قبل الخصم يجب أن يكون أعلى من السعر`, 'problem');
    }
    setSaving(true);
    try {
      await server.changeProducts(changes);
      await reload();
      setEdits({});
      setOnlyChanged(false);
      setChosen(new Set());
      notify('حُفظت التعديلات وظهرت في الموقع');
    } catch (error) {
      notify(messageOf(error), 'problem');
    }
    setSaving(false);
  };

  const openSheet = async (input: HTMLInputElement) => {
    const picked = input.files?.[0];
    input.value = '';
    if (!picked) return;
    try {
      const { readSheet: readExcel } = await import('read-excel-file/universal-single-thread');
      const reading = readSheet((await readExcel(picked)) as Cell[][], catalogue.products);
      if (reading) setSheet(reading);
      else notify('لم نجد عمود «الطراز» في الملف. نزّل الملف من زر «تصدير إلى إكسل» وعدّل فيه', 'problem');
    } catch {
      notify('تعذر فتح الملف. احفظه بصيغة xlsx ثم أعد المحاولة', 'problem');
    }
  };

  const exportSheet = async () => {
    try {
      const { default: writeExcel } = await import('write-excel-file/universal-single-thread');
      const data = [HEADERS.map((value) => ({ value, fontWeight: 'bold' as const })), ...found.map((product) => exportRow(product).map((value) => ({ value })))];
      const blob = await writeExcel(data, { columns: [24, 60, 14, 14, 12].map((width) => ({ width })), rightToLeft: true }).toBlob();
      const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `citycom-${new Date().toISOString().slice(0, 10)}.xlsx` });
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
    } catch (error) {
      notify(messageOf(error), 'problem');
    }
  };

  const acceptSheet = () => {
    for (const { id, hidden: _hidden, ...change } of sheet!.changes) {
      edit(id, Object.fromEntries(Object.entries(change).map(([field, value]) => [field, shown(value)])));
    }
    notify('أُضيفت تعديلات الملف. راجعها ثم اضغط «حفظ ونشر»');
    setSheet(undefined);
    setOnlyChanged(true);
    setPage(1);
  };

  const isChanged = (product: ProductSummary, field: NumberField) => edits[product.id]?.[field] !== undefined && parse(field, typedValue(product, field)) !== product[field];
  const input = (product: ProductSummary, field: NumberField, label: string, placeholder: string) => (
    <><input type="text" inputMode="decimal" dir="ltr" class={isChanged(product, field) ? 'changed' : ''}
      aria-label={`${label} ${product.model}`} aria-invalid={problems.has(`${product.id}:${field}`)} placeholder={placeholder}
      value={typedValue(product, field)} onInput={(event) => edit(product.id, { [field]: event.currentTarget.value })} />
      {isChanged(product, field) && <small class="was">كان: {shown(product[field]) || placeholder}</small>}</>
  );
  const allChosen = found.length > 0 && found.every(({ id }) => chosen.has(id));

  return (
    <>
      <PageHead title="المنتجات">
        <input ref={file} type="file" accept=".xlsx" hidden onChange={(event) => openSheet(event.currentTarget)} />
        <Button onClick={exportSheet}>تصدير إلى إكسل</Button>
        <Button onClick={() => file.current!.click()}>استيراد من إكسل</Button>
        <a class="button button-blue" href="#/products/new"><Icon name="plus" /><span>منتج جديد</span></a>
      </PageHead>
      <div class="tabs">
        {FILTERS.map(({ name, test }, index) => <button type="button" aria-pressed={index === filter} onClick={() => narrow(() => setFilter(index))}><span>{name}</span><strong>{inSection.filter(test).length}</strong></button>)}
      </div>
      <div class="finder">
        <label class="find"><Icon name="search" /><input type="search" aria-label="بحث في المنتجات" placeholder="رقم الطراز أو الاسم" value={query} onInput={(event) => { const { value } = event.currentTarget; narrow(() => setQuery(value)); }} /></label>
        <select aria-label="القسم" value={category} onChange={(event) => { const value = Number(event.currentTarget.value); narrow(() => setCategory(value)); }}>
          <option value={0}>كل الأقسام</option>{catalogue.categories.map(({ id, nameAr }) => <option value={id}>{nameAr}</option>)}
        </select>
        <select aria-label="العلامة التجارية" value={brand} onChange={(event) => { const value = Number(event.currentTarget.value); narrow(() => setBrand(value)); }}>
          <option value={0}>كل العلامات</option>{catalogue.brands.map(({ id, name }) => <option value={id}>{name}</option>)}
        </select>
      </div>
      <label class="choose-all"><input type="checkbox" checked={allChosen} onChange={(event) => choose(found.map(({ id }) => id), event.currentTarget.checked)} /><span>تحديد كل النتائج ({found.length})</span></label>
      {chosen.size > 0 && (
        <div class="bulk">
          <strong>المنتجات المختارة: {chosen.size}</strong>
          <label>تعديل السعر بنسبة <span class="percent"><input type="text" inputMode="text" dir="ltr" placeholder="5" aria-label="نسبة التعديل" value={percent} onInput={(event) => setPercent(event.currentTarget.value)} />%</span></label>
          <Button onClick={changePrices}>تطبيق</Button>
          <Button onClick={() => chosen.forEach((id) => edit(id, { hidden: true }))}>إخفاء من الموقع</Button>
          <Button onClick={() => chosen.forEach((id) => edit(id, { hidden: false }))}>إظهار في الموقع</Button>
          <Button onClick={() => setChosen(new Set())}>إلغاء التحديد</Button>
        </div>
      )}
      <table class="table products">
        <thead><tr><th scope="col"><span class="hidden-text">تحديد</span></th><th scope="col">المنتج</th><th scope="col">القسم</th><th scope="col">السعر</th><th scope="col">قبل الخصم</th><th scope="col">الكمية</th><th scope="col">ظاهر</th></tr></thead>
        <tbody>
          {rows.map((product) => {
            const hidden = edits[product.id]?.hidden ?? product.hidden;
            return (
              <tr key={product.id} class={chosen.has(product.id) ? 'chosen' : ''}>
                <td class="cell-check"><input type="checkbox" aria-label={`تحديد ${product.model}`} checked={chosen.has(product.id)} onChange={(event) => choose([product.id], event.currentTarget.checked)} /></td>
                <td class="cell-product">
                  <a href={`#/products/${product.id}`}>
                    {product.image ? <img src={product.image} alt="" loading="lazy" /> : <span class="no-image"><Icon name="image" /></span>}
                    <span><ModelTag size="small">{product.model}</ModelTag><span class="product-name" dir="ltr">{product.nameEn}</span></span>
                  </a>
                </td>
                <td class="cell-category">{catalogue.categories.find(({ id }) => product.categoryIds.includes(id))?.nameAr ?? 'بلا قسم'}</td>
                <td data-label="السعر (ج.م)">{input(product, 'price', 'سعر', 'عند الطلب')}</td>
                <td data-label="قبل الخصم">{input(product, 'listPrice', 'السعر قبل الخصم', 'بدون')}</td>
                <td data-label="الكمية">{input(product, 'stock', 'كمية', 'غير محددة')}
                  {product.stock === 0 ? <small class="out">نفد</small> : isLowStock(product) && <small class="low">قارب النفاد</small>}</td>
                <td class="cell-switch"><Switch on={!hidden} label={`إظهار ${product.model}`} onChange={(on) => edit(product.id, { hidden: !on })} /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {!found.length && <p class="nothing">لا توجد منتجات بهذه الاختيارات</p>}
      {pageCount > 1 && (
        <div class="pager"><span>{(current - 1) * PAGE + 1} إلى {Math.min(current * PAGE, found.length)} من {found.length}</span>
          <div class="actions"><Button disabled={current === 1} onClick={() => setPage(current - 1)}>السابق</Button><Button disabled={current === pageCount} onClick={() => setPage(current + 1)}>التالي</Button></div>
        </div>
      )}
      {pending && (
        <div class="save-bar"><span>منتجات معدّلة لم تُحفظ بعد: {Math.max(changes.length, 1)}</span>
          <button type="button" class="undo" aria-pressed={reviewing} onClick={() => { setOnlyChanged(!reviewing); setPage(1); }}>{reviewing ? 'عرض كل المنتجات' : 'مراجعة المعدّل'}</button>
          <button type="button" class="undo" onClick={() => setEdits({})}>تراجع</button><Button look="yellow" icon="check" disabled={saving} onClick={save}>{saving ? 'جارٍ الحفظ' : 'حفظ ونشر'}</Button>
        </div>
      )}
      {sheet && (
        <Dialog title="مراجعة ملف إكسل" onClose={() => setSheet(undefined)}>
          <p>منتجات ستتغير: <strong>{sheet.changes.length}</strong></p>
          {sheet.changes.length > 0 && (
            <div class="scroll"><table class="table"><thead><tr><th scope="col">الطراز</th><th scope="col">السعر</th><th scope="col">قبل الخصم</th><th scope="col">الكمية</th></tr></thead>
              <tbody>{sheet.changes.map((change) => {
                const product = byId.get(change.id)!;
                const cell = (field: NumberField, empty: string) => change[field] === undefined
                  ? <td class="same">{shown(product[field]) || empty}</td>
                  : <td><s>{shown(product[field]) || empty}</s> <strong>{shown(change[field]!) || empty}</strong></td>;
                return <tr><td><ModelTag size="small">{product.model}</ModelTag></td>{cell('price', 'عند الطلب')}{cell('listPrice', 'بدون')}{cell('stock', 'غير محددة')}</tr>;
              })}</tbody></table></div>
          )}
          {sheet.unmatched.length > 0 && <p class="problem">طرازات غير موجودة في الموقع أو مكررة ({sheet.unmatched.length}): <bdi dir="ltr">{sheet.unmatched.slice(0, 20).join(', ')}</bdi>{sheet.unmatched.length > 20 && ' وغيرها'}</p>}
          {sheet.invalid.length > 0 && <p class="problem">قيم لم نتمكن من قراءتها ({sheet.invalid.length}): {sheet.invalid.slice(0, 20).join('، ')}</p>}
          <div class="actions"><Button look="blue" disabled={!sheet.changes.length} onClick={acceptSheet}>إضافة التعديلات للمراجعة</Button><Button onClick={() => setSheet(undefined)}>إلغاء</Button></div>
        </Dialog>
      )}
    </>
  );
}
