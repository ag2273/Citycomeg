import { useEffect, useMemo, useState } from 'preact/hooks';
import type { ProductInput } from '../../shared/admin-types.ts';
import { money, readNumber } from '../../shared/format.ts';
import { MANAGEMENT_NAMES } from '../../shared/i18n.ts';
import { SPEC_LABELS } from '../../shared/spec-labels.ts';
import { MANAGEMENT, type Management, type Product } from '../../shared/types.ts';
import { Icon, ModelTag, ProductCard } from '../../shared/ui.tsx';
import { server } from './api.ts';
import type { ViewProps } from './main.tsx';
import { Button, Confirm, Field, ImagePicker, messageOf, moved, PageHead, RichText, Switch } from './parts.tsx';
import { unsaved } from './unsaved.ts';

/** Numbers stay as typed until saving. */
interface Draft extends Omit<ProductInput, 'price' | 'listPrice' | 'stock' | 'lowStockAt' | 'ports'> {
  price: string;
  listPrice: string;
  stock: string;
  lowStockAt: string;
  ports: string;
}

const NEW: Draft = {
  model: '', nameAr: '', nameEn: '', brandId: null, price: '', listPrice: '', stock: '', lowStockAt: '2', ports: '', poe: false, management: null,
  hidden: false, featured: false, categoryIds: [], images: [], specs: [], description: '',
};
const typed = (value: number | null) => (value === null ? '' : money(value));
const toDraft = (product: Product): Draft => ({
  model: product.model, nameAr: product.nameAr ?? '', nameEn: product.nameEn, brandId: product.brandId, price: typed(product.price), listPrice: typed(product.listPrice),
  stock: typed(product.stock), lowStockAt: typed(product.lowStockAt), ports: typed(product.ports), poe: product.poe, management: product.management,
  hidden: product.hidden, featured: product.featured, categoryIds: product.categoryIds, images: product.images, specs: product.specs, description: product.description,
});

function toInput(draft: Draft, initial: Draft, isNew: boolean): ProductInput {
  const number = (text: string, label: string) => {
    if (!text.trim()) return null;
    const value = readNumber(text);
    if (Number.isNaN(value)) throw new Error(`${label}: اكتب رقمًا`);
    return value;
  };
  const { price, listPrice, stock, ...rest } = draft;
  return {
    ...rest,
    ...((isNew || price !== initial.price) && { price: number(price, 'السعر') }),
    ...((isNew || listPrice !== initial.listPrice) && { listPrice: number(listPrice, 'السعر قبل الخصم') }),
    ...((isNew || stock !== initial.stock) && { stock: number(stock, 'الكمية') }),
    lowStockAt: number(draft.lowStockAt, 'حد التنبيه') ?? 0,
    ports: number(draft.ports, 'عدد المنافذ'),
    specs: draft.specs.filter((spec) => spec.label.trim() || spec.value.trim()),
  };
}

export function ProductEditor({ id, ...view }: ViewProps & { id: number | null }) {
  const [product, setProduct] = useState<Draft | undefined>(id === null ? NEW : undefined);
  const [slug, setSlug] = useState('');
  const [problem, setProblem] = useState('');
  useEffect(() => {
    if (id !== null) server.product(id).then((loaded) => { setSlug(loaded.slug); setProduct(toDraft(loaded)); }, (error) => setProblem(messageOf(error)));
  }, []);
  if (problem) return <><PageHead title="تعديل المنتج" /><p class="problem">{problem}</p><a href="#/products">الرجوع إلى المنتجات</a></>;
  if (!product) return <p class="loading">جارٍ التحميل</p>;
  return <Editor {...view} id={id} slug={slug} initial={product} />;
}

function Editor({ catalogue, reload, notify, id, slug, initial }: ViewProps & { id: number | null; slug: string; initial: Draft }) {
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const set = (change: Partial<Draft>) => {
    unsaved.any = true;
    setDraft((current) => ({ ...current, ...change }));
  };
  const field = (key: 'model' | 'nameAr' | 'nameEn' | 'price' | 'listPrice' | 'stock' | 'lowStockAt' | 'ports', label: string, extra: { dir?: 'ltr'; placeholder?: string; disabled?: boolean; numeric?: boolean; hint?: string } = {}) => (
    <Field label={label} value={draft[key] ?? ''} onInput={(value) => set({ [key]: value })} {...extra} />
  );

  const save = async () => {
    setSaving(true);
    try {
      const result = await server.saveProduct(id, toInput(draft, saved, id === null));
      setSaved(draft);
      unsaved.any = false;
      await reload();
      notify('حُفظ المنتج وظهر في الموقع');
      if (id === null) location.hash = `#/products/${result.id}`;
    } catch (error) {
      notify(messageOf(error), 'problem');
    }
    setSaving(false);
  };
  const remove = async () => {
    try {
      await server.deleteProduct(id!);
      unsaved.any = false;
      await reload();
      notify('حُذف المنتج');
      location.hash = '#/products';
    } catch (error) {
      notify(messageOf(error), 'problem');
    }
  };

  const preview = useMemo(() => {
    const number = (text: string) => { const value = text.trim() ? readNumber(text) : NaN; return Number.isNaN(value) ? null : value; };
    return {
      ...draft, id: 0, slug, createdAt: '', model: draft.model || 'الطراز', image: draft.images[0] ?? null,
      price: number(draft.price), listPrice: number(draft.listPrice), stock: number(draft.stock), lowStockAt: number(draft.lowStockAt) ?? 0, ports: null,
    };
  }, [draft]);

  return (
    <form onSubmit={(event) => { event.preventDefault(); void save(); }}>
      <a class="back" href="#/products">كل المنتجات</a>
      <PageHead title={id === null ? 'منتج جديد' : <>تعديل المنتج <ModelTag size="large">{initial.model}</ModelTag></>}>
        {id !== null && !initial.hidden && <a class="button button-light" href={`/product/${slug}`} target="_blank"><Icon name="external" /><span>فتح في الموقع</span></a>}
        {id !== null && <Button icon="trash" onClick={() => setDeleting(true)}>حذف المنتج</Button>}
        <Button look="blue" icon="check" type="submit" disabled={saving}>{saving ? 'جارٍ الحفظ' : 'حفظ ونشر'}</Button>
      </PageHead>
      <div class="editor">
        <div class="editor-main">
          <section class="panel">
            <h2>البيانات الأساسية</h2>
            <div class="pair">
              {field('model', 'رقم الطراز', { dir: 'ltr' })}
              <label class="field"><span>العلامة التجارية</span>
                <select value={draft.brandId ?? ''} onChange={(event) => set({ brandId: Number(event.currentTarget.value) || null })}>
                  <option value="">بلا علامة</option>{catalogue.brands.map((brand) => <option value={brand.id}>{brand.name}</option>)}
                </select>
              </label>
            </div>
            {field('nameAr', 'الاسم بالعربية')}
            {field('nameEn', 'الاسم بالإنجليزية', { dir: 'ltr' })}
            <RichText label="الوصف" dir="auto" html={initial.description} onChange={(description) => set({ description })} />
          </section>
          <section class="panel">
            <h2>الصور</h2>
            <div class="images">
              {draft.images.map((image, index) => (
                <div key={image}>
                  <img src={image} alt={`صورة ${index + 1}`} />
                  {index === 0 ? <span>الصورة الرئيسية</span> : <button type="button" onClick={() => set({ images: moved(draft.images, index, 0) })}>اجعلها الرئيسية</button>}
                  <button type="button" class="icon-button" aria-label={`حذف الصورة ${index + 1}`} onClick={() => set({ images: draft.images.filter((other) => other !== image) })}><Icon name="close" size={18} /></button>
                </div>
              ))}
              <ImagePicker label="رفع صورة" multiple notify={notify} onImage={(path) => { unsaved.any = true; setDraft((current) => ({ ...current, images: [...current.images, path] })); }} />
            </div>
          </section>
          <section class="panel">
            <h2>المواصفات</h2>
            <datalist id="spec-labels">{SPEC_LABELS.map(([label]) => <option value={label} />)}</datalist>
            {draft.specs.map((spec, index) => {
              const change = (update: Partial<typeof spec>) => set({ specs: draft.specs.map((other, at) => (at === index ? { ...other, ...update } : other)) });
              return (
                <div class="spec">
                  <input type="text" list="spec-labels" aria-label="اسم المواصفة" placeholder="المواصفة" value={spec.label} onInput={(event) => change({ label: event.currentTarget.value })} />
                  <input type="text" dir="auto" aria-label={`قيمة ${spec.label}`} placeholder="القيمة" value={spec.value} onInput={(event) => change({ value: event.currentTarget.value })} />
                  <button type="button" class="icon-button" aria-label={`حذف ${spec.label}`} onClick={() => set({ specs: draft.specs.filter((_, at) => at !== index) })}><Icon name="close" /></button>
                </div>
              );
            })}
            <Button icon="plus" onClick={() => set({ specs: [...draft.specs, { label: '', value: '' }] })}>إضافة مواصفة</Button>
          </section>
        </div>
        <div class="editor-side">
          <section class="panel">
            <h2>السعر والكمية</h2>
            <div class="pair">
              {field('price', 'السعر (ج.م)', { dir: 'ltr', placeholder: 'عند الطلب', numeric: true })}
              {field('listPrice', 'قبل الخصم', { dir: 'ltr', placeholder: 'بدون', numeric: true })}
            </div>
            <label class="check"><input type="checkbox" checked={!draft.price.trim()} disabled={!draft.price.trim()} onChange={() => set({ price: '', listPrice: '' })} /><span>عرض «السعر عند الطلب»</span></label>
            <div class="pair">
              {field('stock', 'الكمية', { dir: 'ltr', placeholder: 'غير محددة', numeric: true })}
              {field('lowStockAt', 'نبّهني عند وصولها إلى', { dir: 'ltr', numeric: true })}
            </div>
            <p class="hint">اترك الكمية فارغة ليظهر المنتج متوفرًا دون عدّ</p>
          </section>
          <section class="panel">
            <h2>مكانه في الموقع</h2>
            <fieldset class="category-list"><legend>الأقسام</legend>
              {catalogue.categories.map((category) => (
                <label class="check"><input type="checkbox" checked={draft.categoryIds.includes(category.id)}
                  onChange={(event) => set({ categoryIds: event.currentTarget.checked ? [...draft.categoryIds, category.id] : draft.categoryIds.filter((other) => other !== category.id) })} /><span>{category.nameAr}</span></label>
              ))}
            </fieldset>
            <div class="toggle"><span>ظاهر في الموقع</span><Switch on={!draft.hidden} label="ظاهر في الموقع" onChange={(on) => set({ hidden: !on })} /></div>
            <div class="toggle"><span>مميز في الرئيسية</span><Switch on={draft.featured} label="مميز في الرئيسية" onChange={(featured) => set({ featured })} /></div>
          </section>
          <section class="panel">
            <h2>خيارات التصفية</h2>
            <div class="pair">
              {field('ports', 'عدد المنافذ', { dir: 'ltr', placeholder: 'بدون', numeric: true })}
              <label class="field"><span>الإدارة</span>
                <select value={draft.management ?? ''} onChange={(event) => set({ management: (event.currentTarget.value || null) as Management | null })}>
                  <option value="">بدون</option>{MANAGEMENT.map((value) => <option value={value}>{MANAGEMENT_NAMES[value]}</option>)}
                </select>
              </label>
            </div>
            <label class="check"><input type="checkbox" checked={draft.poe} onChange={(event) => set({ poe: event.currentTarget.checked })} /><span>يدعم PoE</span></label>
          </section>
          <section class="panel"><h2>معاينة الشكل في الموقع</h2><div inert><ProductCard product={preview} lang="ar" /></div></section>
        </div>
      </div>
      {deleting && <Confirm title="حذف المنتج" text={`سيُحذف ${initial.model} نهائيًا مع صوره المرفوعة. إن أردت إخفاءه فقط، أوقف «ظاهر في الموقع».`} action="حذف نهائيًا" onConfirm={remove} onClose={() => setDeleting(false)} />}
    </form>
  );
}
