import { env, SELF } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { asAdmin, models, ORIGIN, read, visit } from './support.ts';

describe('Product page', () => {
  it('shows the Model, name, price, specifications and description', async () => {
    const html = await read('/ar/product/dgs-f1024');
    expect(html).toContain('DGS-F1024');
    expect(html).toContain('سويتش جيجابت 24 منفذًا');
    expect(html).toContain('4,999');
    expect(html).toContain('24 × Gigabit');
    expect(html).toContain('<strong>desktop</strong>');
    expect(html).toContain('/media/b.webp');
  });

  it('is in English by default, with English labels', async () => {
    const html = await read('/product/dgs-f1024');
    expect(html).toContain('<html lang="en" dir="ltr">');
    expect(html).toContain('<th scope="row">Ports</th>');
  });

  it('shows Price on Request instead of a price', async () => {
    const html = await read('/ar/product/fs6622');
    expect(html).toContain('السعر عند الطلب');
    expect(html).toContain('أضفه واسأل عن السعر');
  });

  it('does not let a sold-out Product be added to the Cart', async () => {
    expect(await read('/product/des-1008')).toMatch(/data-add="5" disabled/);
  });

  it('answers 404 with a helpful page for Hidden and unknown Products', async () => {
    for (const slug of ['secret-1', 'nothing-here']) {
      const response = await visit(`/ar/product/${slug}`);
      expect(response.status).toBe(404);
      expect(await response.text()).toContain('لم نجد هذه الصفحة');
    }
  });
});

describe('browsing', () => {
  it('lists the visible Products of a Category, newest first', async () => {
    expect(await models('/product-category/switches')).toEqual(['DGS-F1024', 'TL-SG3452P', 'DES-1008']);
  });

  it('combines filters', async () => {
    expect(await models('/shop?ports=11-20&ports=21-30&ports=31-')).toEqual(['DGS-F1024', 'TL-SG3452P']);
    expect(await models('/shop?ports=31-&brand=1')).toEqual([]);
    expect(await models('/shop?management=managed&poe=1')).toEqual(['TL-SG3452P']);
    expect(await models('/shop?brand=1&available=1')).toEqual(['DGS-F1024']);
    expect(await models('/shop?sale=1')).toEqual(['TL-SG3452P']);
    expect(await models('/shop?min=1000&max=12,000')).toEqual(['DGS-F1024', 'ER7206']);
    expect(await models(`/shop?min=${encodeURIComponent('١٠٠٠')}&max=${encodeURIComponent('١٢٠٠٠')}`)).toEqual(['DGS-F1024', 'ER7206']);
  });

  it('sorts by price with Price on Request last both ways', async () => {
    expect(await models('/shop?sort=price-asc')).toEqual(['DES-1008', 'DGS-F1024', 'ER7206', 'TL-SG3452P', 'FS6622']);
    expect(await models('/shop?sort=price-desc')).toEqual(['TL-SG3452P', 'ER7206', 'DGS-F1024', 'DES-1008', 'FS6622']);
  });

  it('finds a Model however it is typed', async () => {
    for (const query of ['DGS-F1024', 'dgs f1024', 'dgsf1024', 'f1024']) expect(await models(`/shop?q=${encodeURIComponent(query)}`)).toEqual(['DGS-F1024']);
  });

  it('finds Products by Arabic name with interchangeable letters, and by Brand', async () => {
    expect(await models(`/shop?q=${encodeURIComponent('وحده راك')}`)).toEqual(['FS6622']);
    expect(await models('/shop?q=tp-link+router')).toEqual(['ER7206']);
  });

  it('keeps filters while paging', async () => {
    for (let index = 0; index < 30; index++) {
      await asAdmin('POST', '/products', { ...NEW_PRODUCT, model: `X-${index}` });
    }
    expect(await models('/shop?brand=3')).toHaveLength(24);
    expect(await read('/shop?brand=3')).toContain('href="/shop?brand=3&amp;page=2"');
    expect(await models('/shop?brand=3&page=2')).toHaveLength(6);
  });

  it('shows text typed into the search as text', async () => {
    expect(await read(`/shop?q=${encodeURIComponent('<script>alert(1)</script>')}`)).not.toContain('<script>alert(1)');
  });

  it('shows the home page with the Banner, Categories, discounts and Brands', async () => {
    const html = await read('/ar');
    for (const text of ['عنوان الموقع', 'أعلى الخصومات الآن', 'أحدث ما وصل إلى المتجر', 'سويتشات', 'عروض وخصومات حالية', 'TL-SG3452P', '/ar/shop?brand=2']) expect(html).toContain(text);
  });

  it('switches language on the same page', async () => {
    expect(await read('/product-category/switches?brand=1')).toContain('href="/ar/product-category/switches?brand=1"');
    expect(await read('/ar/product-category/switches?brand=1')).toContain('href="/product-category/switches?brand=1"');
  });
});

describe('addresses', () => {
  it.each([
    ['/product/dgs-f1024/', '/product/dgs-f1024'],
    ['/ar/shop/?q=a', '/ar/shop?q=a'],
    ['/product-category/wireless/routers', '/product-category/routers'],
    ['/product/dgs%e2%80%91f1024/', '/product/dgs%e2%80%91f1024'],
    ['/product/dgs%E2%80%91f1024', '/product/dgs-f1024'],
    ['/product-category/routers/old-empty-part', '/product-category/routers'],
    ['/product-category/switches/page/2/', '/product-category/switches/page/2'],
    ['/product-category/switches/page/2', '/product-category/switches?page=2'],
    ['/ar/shop/page/3', '/ar/shop?page=3'],
    ['/en', '/'],
    ['/en/shop?q=a&page=2', '/shop?q=a&page=2'],
    ['/en/product/dgs-f1024', '/product/dgs-f1024'],
    ['/en//evil.example', '/evil.example'],
    ['/?s=dgs+f1024&post_type=product', '/shop?q=dgs%20f1024'],
    ['/checkout', '/cart'],
    ['/refund_returns', '/contact-us'],
    ['//evil.example/', '/evil.example'],
  ])('redirects %s to %s', async (from, to) => {
    const response = await visit(from);
    expect(response.status).toBe(301);
    expect(response.headers.get('Location')).toBe(to);
  });

  it('lists visible pages in both languages in the sitemap', async () => {
    const xml = await read('/sitemap.xml');
    expect(xml).toContain(`<loc>${ORIGIN}/product/dgs-f1024</loc>`);
    expect(xml).toContain(`<loc>${ORIGIN}/ar/product-category/switches</loc>`);
    expect(xml).not.toContain('secret-1');
    expect(await read('/robots.txt')).toContain(`Sitemap: ${ORIGIN}/sitemap.xml`);
  });

  it('keeps a trial copy out of search engines, and only the trial copy', async () => {
    const trial = await SELF.fetch('https://citycomeg.someone.workers.dev/');
    expect(trial.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    expect((await visit('/')).headers.get('X-Robots-Tag')).toBeNull();
  });

  it('has a privacy policy in both languages, linked from every page', async () => {
    await env.DB.prepare("INSERT INTO pages (slug, title_ar, title_en, body_ar, body_en) VALUES ('privacy-policy', 'سياسة الخصوصية', 'Privacy policy', '<p>بياناتك</p>', '<p>Your data</p>')").run();
    expect(await read('/ar/cart')).toContain('href="/ar/privacy-policy"');
    expect(await read('/ar/privacy-policy')).toContain('<p>بياناتك</p>');
    expect(await read('/privacy-policy')).toContain('<p>Your data</p>');
    expect(await read('/sitemap.xml')).toContain(`${ORIGIN}/ar/privacy-policy<`);
  });

  it('lets Cloudflare keep finished pages, and nothing private', async () => {
    const kept = async (path: string) => {
      const { headers } = await visit(path);
      return headers.get('Cloudflare-CDN-Cache-Control') ?? headers.get('Cache-Control');
    };
    for (const path of ['/', '/ar/shop?q=dgs', '/product/dgs-f1024', '/about-us', '/nope', '/sitemap.xml']) expect(await kept(path), path).toContain('max-age=3600');
    for (const path of ['/admin', '/admin/login', '/admin/api/catalogue', '/admin/nope', '/api/nope', '/shop/', '/checkout']) expect(await kept(path), path).toBe('no-store');
  });

  it('gives each page one canonical address and its other language', async () => {
    const html = await read('/ar/product/er7206?utm_source=x');
    expect(html).toContain(`<link rel="canonical" href="${ORIGIN}/ar/product/er7206"`);
    for (const language of ['en', 'x-default']) expect(html).toContain(`hreflang="${language}" href="${ORIGIN}/product/er7206"`);
  });
});

const NEW_PRODUCT = {
  model: 'X', nameAr: null, nameEn: 'Test', brandId: 3, price: 10, listPrice: null, stock: null, lowStockAt: 2, ports: null, poe: false, management: null,
  hidden: false, featured: false, categoryIds: [], images: [], specs: [], description: '',
};
