import { describe, expect, it } from 'vitest';
import { mapProduct, type SourceProduct } from '../../scripts/lib/map-product.ts';
import { readSpecs } from '../../scripts/lib/read-specs.ts';

const source = (over: Partial<SourceProduct>): SourceProduct => ({
  id: 1, name: 'DGS-F1024 D-Link 24 Port 10/100/1000 Mbps Unmanaged Switch', slug: 'dgs-f1024', brands: ['D-Link'],
  price: 4999, regular_price: 4999, in_stock: true, stock_quantity: null, ...over,
});

describe('importing a Product', () => {
  it.each([
    ['DGS-F1024 D-Link 24 Port 10/100/1000 Mbps Unmanaged Switch', 'DGS-F1024'],
    ['MikroTik hEX RB750Gr3 5-Port Gigabit Router', 'RB750Gr3'],
    ['Archer T2U Nano TP-LinkAC600 Nano Wireless USB Adapter', 'Archer T2U Nano'],
    ['Deco M5 TP-Link AC1300 Whole Home Mesh Wi-Fi System (2Pack)', 'Deco M5'],
    ['DGS-F1500-28XS ,D-link , 24 Port SFP Managed Switch with 10G Uplinks', 'DGS-F1500-28XS'],
    ['tapo c222 TP-Link Pan/Tilt AI Home Security Wi-Fi Camera', 'Tapo C222'],
    ['20256 (CR111) UGreen USB Ethernet Adapter USB 3.0 to 10/100/1000', '20256'],
  ])('reads the Model from "%s"', (name, model) => {
    expect(mapProduct(source({ name })).model).toBe(model);
  });

  it('writes the Brand one way, whatever the source spelling', () => {
    const product = mapProduct(source({ name: 'GRP2604P Grand Stream 3Line Essential IP Phone', brands: ['GRANDSTREAM'] }));
    expect(product.brand).toBe('Grandstream');
    expect(product.nameEn).toBe('Grandstream 3Line Essential IP Phone');
  });

  it('finds the Brand in the name when the source has none', () => {
    expect(mapProduct(source({ name: 'RE205 TP-LINK AC750 Wi-Fi Range Extender', brands: [] })).brand).toBe('TP-Link');
  });

  it('gives switches an Arabic name and filter facts', () => {
    expect(mapProduct(source({}))).toMatchObject({ nameAr: 'سويتش D-Link جيجابت 24 منفذًا', ports: 24, poe: false, management: 'unmanaged' });
    expect(mapProduct(source({ name: 'CBS220-24T-4G Cisco Business Smart Switch ,24 10/100/1000 ports and 4 Gigabit SFP', brands: ['Cisco Systems'] })))
      .toMatchObject({ ports: 24, management: 'smart' });
    expect(mapProduct(source({ name: 'LS1005 TP-link 5× 10/100Mbps Auto-Negotiation RJ45 ports, Desktop Switch' })).ports).toBe(5);
  });

  it('keeps a List Price only when it is higher than the price', () => {
    expect(mapProduct(source({ price: 4975, regular_price: 6000 })).listPrice).toBe(6000);
    expect(mapProduct(source({ price: 4975, regular_price: 4975 })).listPrice).toBeNull();
    expect(mapProduct(source({ price: null, regular_price: null }))).toMatchObject({ price: null, listPrice: null });
  });

  it('tells Untracked Stock from sold out', () => {
    expect(mapProduct(source({ in_stock: true, stock_quantity: null })).stock).toBeNull();
    expect(mapProduct(source({ in_stock: true, stock_quantity: 2 })).stock).toBe(2);
    expect(mapProduct(source({ in_stock: false, stock_quantity: null })).stock).toBe(0);
  });
});

describe('reading specifications', () => {
  it('translates known labels and leaves out conflicting ones', () => {
    const html = '<li><strong>Weight:</strong> 1.3 kg</li><p><strong>Dimensions (W x D x H)</strong>: 280 x 178 mm</p>' +
      '<li><strong>Interface:</strong> SATA</li><li><strong>Interface:</strong> USB</li><li><strong>Warranty:</strong> 3 years</li>';
    expect(readSpecs(html)).toEqual([{ label: 'الأبعاد', value: '280 x 178 mm' }, { label: 'الوزن', value: '1.3 kg' }]);
  });

  it('reads a heading above a short list, and leaves feature lists out', () => {
    const html = `<p><strong>Device Interfaces</strong></p><ul><li>24 x 10/100/1000 Mbps LAN ports</li></ul>
      <p><strong>Temperature</strong></p><ul><li>Operating: 0 to 40 °C</li><li>Storage: -40 to 70 °C</li></ul>
      <h3>Weight</h3> <ul><li>1.3kg.</li></ul>
      <p><strong>Color</strong></p><ul><li>One</li><li>Two</li><li>Three</li><li>Four</li></ul>`;
    expect(readSpecs(html)).toEqual([
      { label: 'الواجهات', value: '24 x 10/100/1000 Mbps LAN ports' },
      { label: 'الوزن', value: '1.3kg' },
      { label: 'حرارة التشغيل', value: '0 to 40 °C' },
    ]);
  });
});
