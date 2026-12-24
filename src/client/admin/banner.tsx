import { useState } from 'preact/hooks';
import { MAX_SLIDE_PRODUCTS, MAX_SLIDES } from '../../shared/limits.ts';
import { searchProducts } from '../../shared/search.ts';
import { SLIDE_COLORS, STARTING_BANNER, type Banner, type Bilingual, type Slide } from '../../shared/site-content.ts';
import type { ProductSummary } from '../../shared/types.ts';
import { Icon, ModelTag } from '../../shared/ui.tsx';
import { Button, Field, ImagePicker, moved, Switch, type Notify } from './parts.tsx';

const KINDS: Record<Slide['kind'], string> = { picture: 'صورة ونص', offers: 'أعلى الخصومات', newest: 'أحدث المنتجات' };
const COLORS: Record<Slide['color'], string> = { blue: 'أزرق', yellow: 'أصفر', ink: 'كحلي', white: 'أبيض' };
const SECONDS = [5, 7, 10, 15];
/** Pictures in the Banner are shown larger than Product pictures. */
const BANNER_IMAGE_SIDE = 1600;

export function BannerEditor({ banner, products, notify, onChange }: { banner: Banner; products: ProductSummary[]; notify: Notify; onChange: (banner: Banner) => void }) {
  const [chosen, setChosen] = useState(0);
  const { slides, seconds } = banner;
  const setSlides = (next: Slide[]) => onChange({ ...banner, slides: next });
  const change = (index: number, edit: Partial<Slide>) => setSlides(slides.map((slide, place) => (place === index ? { ...slide, ...edit } : slide)));
  const move = (from: number, to: number) => {
    setSlides(moved(slides, from, to));
    setChosen(chosen === from ? to : chosen === to ? from : chosen);
  };
  const add = (kind: Slide['kind']) => {
    setSlides([...slides, structuredClone({ ...STARTING_BANNER.slides.find((slide) => slide.kind === kind)!, ...(kind === 'picture' && { image: null, showBrands: false }) })]);
    setChosen(slides.length);
  };
  const remove = (index: number) => {
    if (!confirm(`هل تريد حذف صفحة «${slides[index]!.label.ar}» من البانر؟`)) return;
    setSlides(slides.filter((_, place) => place !== index));
    setChosen(0);
  };
  const slide = slides[chosen];

  return (
    <section class="panel stack">
      <h2>البانر الرئيسي</h2>
      <div class="banner-editor">
        <div class="stack">
          <ul class="sortable">
            {slides.map((item, index) => (
              <li class={index === chosen ? 'chosen' : ''}>
                <span class="arrows">
                  <button type="button" aria-label={`رفع ${item.label.ar}`} disabled={index === 0} onClick={() => move(index, index - 1)}><Icon name="up" size={18} /></button>
                  <button type="button" aria-label={`خفض ${item.label.ar}`} disabled={index === slides.length - 1} onClick={() => move(index, index + 1)}><Icon name="down" size={18} /></button>
                </span>
                <span class={`swatch swatch-${item.color}`} />
                <button type="button" class="link name" aria-pressed={index === chosen} onClick={() => setChosen(index)}>{item.label.ar}</button>
                <Switch on={!item.hidden} label={`إظهار ${item.label.ar}`} onChange={(on) => change(index, { hidden: !on })} />
              </li>
            ))}
          </ul>
          {slides.length < MAX_SLIDES && (
            <label class="field"><span>إضافة صفحة</span>
              <select value="" onChange={(event) => { const kind = event.currentTarget.value as Slide['kind']; event.currentTarget.value = ''; if (kind) add(kind); }}>
                <option value="">اختر نوع الصفحة</option>{Object.entries(KINDS).map(([kind, name]) => <option value={kind}>{name}</option>)}
              </select>
            </label>
          )}
          <label class="field"><span>مدة كل صفحة</span>
            <select value={seconds} onChange={(event) => onChange({ ...banner, seconds: Number(event.currentTarget.value) })}>
              {[...new Set([...SECONDS, seconds])].sort((a, b) => a - b).map((value) => <option value={value}>{value} {value <= 10 ? 'ثوانٍ' : 'ثانية'}</option>)}
            </select>
          </label>
        </div>
        {slide && <SlideForm key={chosen} slide={slide} products={products} notify={notify} onChange={(edit) => change(chosen, edit)} onRemove={() => remove(chosen)} />}
      </div>
    </section>
  );
}

function SlideForm({ slide, products, notify, onChange, onRemove }: { slide: Slide; products: ProductSummary[]; notify: Notify; onChange: (edit: Partial<Slide>) => void; onRemove: () => void }) {
  const both = (key: 'label' | 'title' | 'text' | 'button', label: string) => {
    const value: Bilingual = slide[key];
    return (
      <div class="pair">
        <Field label={label} value={value.ar} onInput={(ar) => onChange({ [key]: { ...value, ar } })} />
        <Field label={`${label} (بالإنجليزية)`} dir="ltr" value={value.en} onInput={(en) => onChange({ [key]: { ...value, en } })} />
      </div>
    );
  };
  const picture = (key: 'image' | 'mobileImage', name: string) => (
    <>
      {slide[key] && <div class={`swatch-${slide.color}`}><img src={slide[key]} alt={name} /><button type="button" class="icon-button" aria-label={`إزالة ${name}`} onClick={() => onChange({ [key]: null })}><Icon name="close" size={18} /></button></div>}
      <ImagePicker label={slide[key] ? `تغيير ${name}` : `رفع ${name}`} notify={notify} maxSide={BANNER_IMAGE_SIDE} onImage={(path) => onChange({ [key]: path })} />
    </>
  );
  return (
    <div class="stack">
      <h3>{slide.label.ar || KINDS[slide.kind]}</h3>
      {both('label', 'الاسم المختصر')}
      {both('title', 'العنوان')}
      {both('text', 'النص تحت العنوان')}
      {both('button', 'نص الزر')}
      <Field label="الزر يفتح" dir="ltr" value={slide.link} onInput={(link) => onChange({ link })} hint="‏‎/shop‎ لكل المنتجات، و‎/shop?sale=1‎ للعروض، أو أي رابط كامل يبدأ بـ ‎https://‎" />
      {slide.kind === 'picture' && (
        <>
          <div class="field"><span>الصورة</span></div>
          <div class="images">{picture('image', 'الصورة')}{picture('mobileImage', 'صورة الهاتف')}</div>
          <p class="hint">الأفضل صورة بخلفية شفافة وعرض 1500 بكسل. صورة الهاتف اختيارية.</p>
          <div class="toggle"><span>إظهار لوجوهات العلامات التجارية</span><Switch on={slide.showBrands} label="إظهار لوجوهات العلامات التجارية" onChange={(showBrands) => onChange({ showBrands })} /></div>
        </>
      )}
      {slide.kind !== 'picture' && <SlideProducts slide={slide} products={products} onChange={(ids) => onChange({ products: ids })} />}
      <div class="field"><span>لون الخلفية</span></div>
      <div class="swatches" role="group" aria-label="لون الخلفية">
        {SLIDE_COLORS.map((color) => <button type="button" class={`swatch swatch-${color}`} aria-label={COLORS[color]} aria-pressed={slide.color === color} onClick={() => onChange({ color })} />)}
      </div>
      <div class="actions"><Button icon="trash" onClick={onRemove}>حذف الصفحة</Button></div>
    </div>
  );
}

function SlideProducts({ slide, products, onChange }: { slide: Slide; products: ProductSummary[]; onChange: (ids: number[]) => void }) {
  const [query, setQuery] = useState('');
  const ids = slide.products;
  const suggestions = query.trim() ? searchProducts(products.filter(({ id, hidden }) => !hidden && !ids.includes(id)), query).slice(0, 6) : [];
  return (
    <>
      <div class="field"><span>المنتجات</span><small>{ids.length ? 'تظهر المنتجات التي اخترتها فقط. احذفها كلها ليعود الاختيار تلقائيًا.' : `يختار الموقع ${slide.kind === 'offers' ? 'المنتجات الأعلى خصمًا' : 'أحدث المنتجات'} تلقائيًا. أضف منتجات لتختارها بنفسك.`}</small></div>
      {ids.length > 0 && (
        <ul class="sortable">
          {ids.map((id, index) => {
            const product = products.find((candidate) => candidate.id === id);
            return (
              <li key={id}>
                <span class="arrows">
                  <button type="button" aria-label={`رفع ${product?.model}`} disabled={index === 0} onClick={() => onChange(moved(ids, index, index - 1))}><Icon name="up" size={18} /></button>
                  <button type="button" aria-label={`خفض ${product?.model}`} disabled={index === ids.length - 1} onClick={() => onChange(moved(ids, index, index + 1))}><Icon name="down" size={18} /></button>
                </span>
                {product?.image ? <img src={product.image} alt="" /> : <span class="no-image"><Icon name="image" /></span>}
                <span class="name">{product ? <ModelTag size="small">{product.model}</ModelTag> : 'منتج محذوف'}</span>
                <button type="button" class="icon-button" aria-label={`إزالة ${product?.model}`} onClick={() => onChange(ids.filter((other) => other !== id))}><Icon name="close" size={18} /></button>
              </li>
            );
          })}
        </ul>
      )}
      {ids.length < MAX_SLIDE_PRODUCTS && (
        <div class="suggest">
          <Field label="إضافة منتج" placeholder="رقم الطراز" value={query} onInput={setQuery} />
          {suggestions.map((product) => <button type="button" onClick={() => { onChange([...ids, product.id]); setQuery(''); }}><ModelTag size="small">{product.model}</ModelTag><span dir="ltr">{product.nameEn}</span></button>)}
        </div>
      )}
    </>
  );
}
