import { useState } from 'preact/hooks';
import { texts } from '../../shared/i18n.ts';
import type { Brand, Category } from '../../shared/types.ts';
import { Icon } from '../../shared/ui.tsx';
import { server, type CategoryInput } from './api.ts';
import type { ViewProps } from './main.tsx';
import { Button, Dialog, Field, ImagePicker, messageOf, PageHead, Switch } from './parts.tsx';

export function CategoriesView({ catalogue, reload, notify }: ViewProps) {
  const { categories, brands, products } = catalogue;
  const [editing, setEditing] = useState<Category | 'new'>();
  const [brand, setBrand] = useState<Brand | 'new'>();
  const [dragged, setDragged] = useState<number>();
  const count = texts('ar').productCount;

  const run = async (task: Promise<unknown>, done: string): Promise<boolean> => {
    try {
      await task;
      await reload();
      notify(done);
      return true;
    } catch (error) {
      notify(messageOf(error), 'problem');
      return false;
    }
  };
  const move = (from: number, to: number) => {
    if (from === to || to < 0 || to >= categories.length) return;
    const ids = categories.map(({ id }) => id);
    ids.splice(to, 0, ...ids.splice(from, 1));
    void run(server.orderCategories(ids), 'تغيّر الترتيب في الموقع');
  };

  return (
    <>
      <PageHead title="الأقسام والعلامات" note="اسحب القسم أو استخدم السهمين لتغيير ترتيبه في الموقع">
        <Button look="blue" icon="plus" onClick={() => setEditing('new')}>قسم جديد</Button>
      </PageHead>
      <div class="columns">
        <section class="panel">
          <h2>الأقسام</h2>
          <ul class="sortable">
            {categories.map((category, index) => (
              <li key={category.id} draggable class={dragged === index ? 'dragged' : ''} onDragStart={() => setDragged(index)} onDragEnd={() => setDragged(undefined)}
                onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); if (dragged !== undefined) move(dragged, index); }}>
                <span class="arrows">
                  <button type="button" aria-label={`رفع ${category.nameAr}`} disabled={index === 0} onClick={() => move(index, index - 1)}><Icon name="up" size={18} /></button>
                  <button type="button" aria-label={`خفض ${category.nameAr}`} disabled={index === categories.length - 1} onClick={() => move(index, index + 1)}><Icon name="down" size={18} /></button>
                </span>
                {category.image ? <img src={category.image} alt="" draggable={false} loading="lazy" /> : <span class="no-image"><Icon name="image" /></span>}
                <button type="button" class="link name" onClick={() => setEditing(category)}>{category.nameAr}</button>
                <small>{count(products.filter(({ categoryIds }) => categoryIds.includes(category.id)).length)}</small>
                <Switch on={!category.hidden} label={`إظهار ${category.nameAr}`} onChange={(on) => run(server.saveCategory(category.id, { ...category, hidden: !on }), on ? 'ظهر القسم في الموقع' : 'أُخفي القسم من الموقع')} />
              </li>
            ))}
          </ul>
        </section>
        <section class="panel">
          <div class="page-head"><h2>العلامات التجارية</h2><Button icon="plus" onClick={() => setBrand('new')}>علامة جديدة</Button></div>
          <ul class="brand-list">
            {brands.map((item) => <li><button type="button" class="link name" onClick={() => setBrand(item)}><bdi>{item.name}</bdi></button><small>{count(products.filter(({ brandId }) => brandId === item.id).length)}</small></li>)}
          </ul>
        </section>
      </div>
      {editing && <CategoryDialog category={editing === 'new' ? null : editing} notify={notify} onClose={() => setEditing(undefined)}
        onSave={(id, input) => run(server.saveCategory(id, input), 'حُفظ القسم')} onDelete={(id) => run(server.deleteCategory(id), 'حُذف القسم')} />}
      {brand && <BrandDialog brand={brand === 'new' ? null : brand} onClose={() => setBrand(undefined)}
        onSave={(id, name) => run(server.saveBrand(id, name), 'حُفظت العلامة')} onDelete={(id) => run(server.deleteBrand(id), 'حُذفت العلامة')} />}
    </>
  );
}

function CategoryDialog({ category, notify, onClose, onSave, onDelete }: {
  category: Category | null; notify: ViewProps['notify']; onClose: () => void; onSave: (id: number | null, input: CategoryInput) => Promise<boolean>; onDelete: (id: number) => Promise<boolean>;
}) {
  const [draft, setDraft] = useState<CategoryInput>(category ?? { nameAr: '', nameEn: '', image: null, hidden: false });
  const set = (change: Partial<CategoryInput>) => setDraft((current) => ({ ...current, ...change }));
  const closeAfter = async (task: Promise<boolean>) => { if (await task) onClose(); };
  return (
    <Dialog title={category ? 'تعديل القسم' : 'قسم جديد'} onClose={onClose}>
      <form class="stack" onSubmit={(event) => { event.preventDefault(); void closeAfter(onSave(category?.id ?? null, draft)); }}>
        <Field label="الاسم بالعربية" value={draft.nameAr} onInput={(nameAr) => set({ nameAr })} />
        <Field label="الاسم بالإنجليزية" dir="ltr" value={draft.nameEn} onInput={(nameEn) => set({ nameEn })} />
        <div class="images">{draft.image && <div><img src={draft.image} alt="صورة القسم" /></div>}<ImagePicker label={draft.image ? 'تغيير الصورة' : 'رفع صورة'} notify={notify} onImage={(image) => set({ image })} /></div>
        <div class="actions"><Button look="blue" type="submit">حفظ</Button>{category && <Button icon="trash" onClick={() => closeAfter(onDelete(category.id))}>حذف القسم</Button>}</div>
      </form>
    </Dialog>
  );
}

function BrandDialog({ brand, onClose, onSave, onDelete }: { brand: Brand | null; onClose: () => void; onSave: (id: number | null, name: string) => Promise<boolean>; onDelete: (id: number) => Promise<boolean> }) {
  const [name, setName] = useState(brand?.name ?? '');
  const closeAfter = async (task: Promise<boolean>) => { if (await task) onClose(); };
  return (
    <Dialog title={brand ? 'تعديل العلامة' : 'علامة جديدة'} onClose={onClose}>
      <form class="stack" onSubmit={(event) => { event.preventDefault(); void closeAfter(onSave(brand?.id ?? null, name)); }}>
        <Field label="اسم العلامة" dir="ltr" value={name} onInput={setName} />
        <div class="actions"><Button look="blue" type="submit">حفظ</Button>{brand && <Button icon="trash" onClick={() => closeAfter(onDelete(brand.id))}>حذف العلامة</Button>}</div>
      </form>
    </Dialog>
  );
}
