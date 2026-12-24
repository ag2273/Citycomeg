import { render } from 'preact';
import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import type { AdminCatalogue } from '../../shared/admin-types.ts';
import { Icon, type IconName } from '../../shared/ui.tsx';
import { server } from './api.ts';
import { CategoriesView } from './categories.tsx';
import { ContentView } from './content.tsx';
import { OrdersView } from './orders.tsx';
import { Button, messageOf, type Notify } from './parts.tsx';
import { ProductEditor } from './product-editor.tsx';
import { ProductsView } from './products.tsx';
import { unsaved } from './unsaved.ts';

export interface ViewProps {
  catalogue: AdminCatalogue;
  /** Reads everything again after a save. */
  reload: () => Promise<void>;
  notify: Notify;
}

const LINKS: { path: string; name: string; icon: IconName }[] = [
  { path: 'products', name: 'المنتجات', icon: 'box' },
  { path: 'orders', name: 'الطلبات', icon: 'list' },
  { path: 'categories', name: 'الأقسام والعلامات', icon: 'grid' },
  { path: 'content', name: 'واجهة الموقع', icon: 'home' },
];

const currentPath = () => location.hash.replace(/^#\/?/, '') || 'products';

function useRoute(): string {
  const [path, setPath] = useState(currentPath);
  useEffect(() => {
    let shown = location.hash;
    const changed = () => {
      if (location.hash === shown) return;
      if (unsaved.any && !confirm('لديك تعديلات لم تُحفظ. هل تريد الخروج دون حفظها؟')) {
        history.replaceState(null, '', shown || '#/products');
        return;
      }
      unsaved.any = false;
      shown = location.hash;
      setPath(currentPath());
      scrollTo(0, 0);
    };
    const leaving = (event: BeforeUnloadEvent) => { if (unsaved.any) event.preventDefault(); };
    addEventListener('hashchange', changed);
    addEventListener('beforeunload', leaving);
    return () => { removeEventListener('hashchange', changed); removeEventListener('beforeunload', leaving); };
  }, []);
  return path;
}

function App() {
  const path = useRoute();
  const [catalogue, setCatalogue] = useState<AdminCatalogue>();
  const [failure, setFailure] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState<{ message: string; kind: 'done' | 'problem' }>();
  const timer = useRef(0);

  const notify = useCallback<Notify>((message, kind = 'done') => {
    setNotice({ message, kind });
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNotice(undefined), kind === 'done' ? 4000 : 10_000);
  }, []);
  const reload = useCallback(async () => setCatalogue(await server.catalogue()), []);
  const start = () => { setFailure(''); reload().catch((error) => setFailure(messageOf(error))); };
  useEffect(start, []);
  useEffect(() => setMenuOpen(false), [path]);

  if (failure) return <div class="loading"><p>{failure}</p><div class="actions"><Button look="blue" onClick={start}>إعادة المحاولة</Button><a class="button button-light" href="/admin/login">تسجيل الدخول</a></div></div>;
  if (!catalogue) return <p class="loading">جارٍ التحميل</p>;

  const [section, detail] = path.split('/');
  const view = { catalogue, reload, notify };
  const counts: Record<string, number> = { products: catalogue.products.length, orders: catalogue.newOrders };

  return (
    <div class="shell">
      <header class="admin-bar">
        <button type="button" class="icon-button" aria-label="القائمة" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}><Icon name="menu" size={24} /></button>
        <strong>{LINKS.find((link) => link.path === section)?.name}</strong>
        <a class="icon-button bar-add" href="#/products/new" aria-label="منتج جديد"><Icon name="plus" size={22} /></a>
      </header>
      <aside class={`side ${menuOpen ? 'open' : ''}`}>
        <img src="/brand/logo-white.png" alt="سيتي كوم" width="180" />
        <nav aria-label="لوحة الإدارة">
          {LINKS.map((link) => (
            <a href={`#/${link.path}`} aria-current={link.path === section ? 'page' : undefined}>
              <Icon name={link.icon} /><span>{link.name}</span>{counts[link.path] ? <small>{counts[link.path]}</small> : null}
            </a>
          ))}
        </nav>
        <div class="side-end">
          <a href="/" target="_blank"><Icon name="external" /><span>فتح الموقع</span></a>
          <button type="button" onClick={() => server.signOut().then(() => location.reload(), (error) => notify(messageOf(error), 'problem'))}><Icon name="exit" /><span>تسجيل الخروج</span></button>
        </div>
      </aside>
      <main>
        {section === 'orders' ? <OrdersView {...view} />
          : section === 'categories' ? <CategoriesView {...view} />
          : section === 'content' ? <ContentView {...view} />
          : detail ? <ProductEditor {...view} key={detail} id={detail === 'new' ? null : Number(detail)} />
          : <ProductsView {...view} />}
      </main>
      {notice && <div class={`toast ${notice.kind}`} role={notice.kind === 'problem' ? 'alert' : 'status'}><span>{notice.message}</span><button type="button" class="icon-button" aria-label="إغلاق" onClick={() => setNotice(undefined)}><Icon name="close" size={18} /></button></div>}
    </div>
  );
}

const root = document.getElementById('app')!;
root.replaceChildren();
render(<App />, root);
