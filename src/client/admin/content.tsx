import { useState } from 'preact/hooks';
import type { TextPageInput } from '../../shared/admin-types.ts';
import { MAX_SHOWCASE } from '../../shared/limits.ts';
import { searchProducts } from '../../shared/search.ts';
import type { SiteContent } from '../../shared/site-content.ts';
import { Icon, ModelTag } from '../../shared/ui.tsx';
import { server } from './api.ts';
import type { ViewProps } from './main.tsx';
import { Button, Dialog, Field, messageOf, moved, PageHead, RichText } from './parts.tsx';
import { unsaved } from './unsaved.ts';

const PAGES = [['about-us', 'من نحن'], ['faq', 'الأسئلة الشائعة'], ['contact-us', 'تواصل معنا'], ['privacy-policy', 'سياسة الخصوصية']] as const;

type Key<T> = { [K in keyof SiteContent]: SiteContent[K] extends T ? K : never }[keyof SiteContent];

export function ContentView({ catalogue, reload, notify }: ViewProps) {
  const [draft, setDraft] = useState(catalogue.content);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState<{ slug: string; content: TextPageInput }>();

  const set = (change: Partial<SiteContent>) => { unsaved.any = true; setDraft((current) => ({ ...current, ...change })); };
  const line = (key: Key<string>, label: string, dir?: 'ltr') => <Field label={label} dir={dir} value={draft[key]} onInput={(value) => set({ [key]: value })} />;
  const both = (key: Key<{ ar: string; en: string }>, label: string, rows?: number) => (
    <>
      <Field label={label} rows={rows} value={draft[key].ar} onInput={(ar) => set({ [key]: { ...draft[key], ar } })} />
      <Field label={`${label} (بالإنجليزية)`} rows={rows} dir="ltr" value={draft[key].en} onInput={(en) => set({ [key]: { ...draft[key], en } })} />
    </>
  );
  const move = (from: number, to: number) => {
    set({ showcase: moved(draft.showcase, from, to) });
  };
  const suggestions = query.trim() ? searchProducts(catalogue.products.filter(({ id, hidden }) => !hidden && !draft.showcase.includes(id)), query).slice(0, 6) : [];

  const save = async () => {
    setSaving(true);
    try {
      await server.saveContent(draft);
      unsaved.any = false;
      await reload();
      notify('حُفظت التعديلات وظهرت في الموقع');
    } catch (error) {
      notify(messageOf(error), 'problem');
    }
    setSaving(false);
  };

  return (
    <>
      <PageHead title="واجهة الموقع"><Button look="blue" icon="check" disabled={saving} onClick={save}>{saving ? 'جارٍ الحفظ' : 'حفظ ونشر'}</Button></PageHead>
      <div class="columns">
        <div class="stack">
          <section class="panel stack">
            <h2>مقدمة الصفحة الرئيسية</h2>
            {both('homeTitle', 'العنوان')}
            {both('homeText', 'النص تحت العنوان', 3)}
            <div class="field"><span>المنتجات في الراك</span></div>
            <ul class="sortable">
              {draft.showcase.map((id, index) => {
                const product = catalogue.products.find((candidate) => candidate.id === id);
                return (
                  <li key={id}>
                    <span class="arrows">
                      <button type="button" aria-label={`رفع ${product?.model}`} disabled={index === 0} onClick={() => move(index, index - 1)}><Icon name="up" size={18} /></button>
                      <button type="button" aria-label={`خفض ${product?.model}`} disabled={index === draft.showcase.length - 1} onClick={() => move(index, index + 1)}><Icon name="down" size={18} /></button>
                    </span>
                    {product?.image ? <img src={product.image} alt="" /> : <span class="no-image"><Icon name="image" /></span>}
                    <span class="name">{product ? <ModelTag size="small">{product.model}</ModelTag> : 'منتج محذوف'}</span>
                    <button type="button" class="icon-button" aria-label={`إزالة ${product?.model}`} onClick={() => set({ showcase: draft.showcase.filter((other) => other !== id) })}><Icon name="close" size={18} /></button>
                  </li>
                );
              })}
            </ul>
            {draft.showcase.length < MAX_SHOWCASE && (
              <div class="suggest">
                <Field label="إضافة منتج إلى الراك" placeholder="رقم الطراز" value={query} onInput={setQuery} />
                {suggestions.map((product) => <button type="button" onClick={() => { set({ showcase: [...draft.showcase, product.id] }); setQuery(''); }}><ModelTag size="small">{product.model}</ModelTag><span dir="ltr">{product.nameEn}</span></button>)}
              </div>
            )}
          </section>
          <section class="panel stack"><h2>تنبيه الأسعار</h2>{both('priceNotice', 'النص', 2)}</section>
        </div>
        <div class="stack">
          <section class="panel stack">
            <h2>واتساب وبيانات التواصل</h2>
            <div class="pair">{line('whatsapp', 'رقم استقبال الطلبات', 'ltr')}{line('mobile', 'هاتف محمول إضافي', 'ltr')}</div>
            <div class="pair">{line('landline', 'الهاتف الأرضي', 'ltr')}{line('email', 'البريد الإلكتروني', 'ltr')}</div>
            {both('hours', 'مواعيد العمل')}
          </section>
          <section class="panel stack"><h2>العناوين</h2>{both('office', 'المكتب')}{both('showroom', 'المعرض')}</section>
          <section class="panel stack"><h2>حسابات التواصل الاجتماعي</h2>{line('facebook', 'Facebook', 'ltr')}{line('instagram', 'Instagram', 'ltr')}{line('linkedin', 'LinkedIn', 'ltr')}{line('youtube', 'YouTube', 'ltr')}</section>
          <section class="panel">
            <h2>صفحات الموقع</h2>
            <ul class="brand-list">
              {PAGES.map(([slug, name]) => <li><span class="name">{name}</span><Button onClick={() => server.page(slug).then((content) => setPage({ slug, content }), (error) => notify(messageOf(error), 'problem'))}>تعديل</Button></li>)}
            </ul>
          </section>
        </div>
      </div>
      {page && <TextPageDialog {...page} notify={notify} onClose={() => setPage(undefined)} />}
    </>
  );
}

function TextPageDialog({ slug, content, notify, onClose }: { slug: string; content: TextPageInput; notify: ViewProps['notify']; onClose: () => void }) {
  const [draft, setDraft] = useState(content);
  const set = (change: Partial<TextPageInput>) => setDraft((current) => ({ ...current, ...change }));
  const close = () => { if (draft === content || confirm('لم تُحفظ تعديلات الصفحة. هل تريد إغلاقها دون حفظ؟')) onClose(); };
  const save = async (event: Event) => {
    event.preventDefault();
    try {
      await server.savePage(slug, draft);
      notify('حُفظت الصفحة وظهرت في الموقع');
      onClose();
    } catch (error) {
      notify(messageOf(error), 'problem');
    }
  };
  return (
    <Dialog title={content.titleAr} onClose={close}>
      <form class="stack" onSubmit={save}>
        <Field label="العنوان" value={draft.titleAr} onInput={(titleAr) => set({ titleAr })} />
        <RichText label="النص" dir="rtl" html={content.bodyAr} onChange={(bodyAr) => set({ bodyAr })} />
        <Field label="العنوان (بالإنجليزية)" dir="ltr" value={draft.titleEn} onInput={(titleEn) => set({ titleEn })} />
        <RichText label="النص (بالإنجليزية)" dir="ltr" html={content.bodyEn} onChange={(bodyEn) => set({ bodyEn })} />
        <div class="actions"><Button look="blue" type="submit">حفظ ونشر</Button><Button onClick={close}>إلغاء</Button></div>
      </form>
    </Dialog>
  );
}
