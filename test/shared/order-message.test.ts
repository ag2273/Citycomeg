import { describe, expect, it } from 'vitest';
import { orderMessage } from '../../src/shared/order-message.ts';
import { internationalPhone, whatsAppLink } from '../../src/shared/phone.ts';

const ORDER = {
  name: 'محمد سمير ',
  phone: '01012345678',
  note: '',
  lines: [{ model: 'DGS-F1024', quantity: 2, price: 4999 }, { model: 'FS6622', quantity: 1, price: null }],
};

describe('Order Message', () => {
  it('lists the whole Cart in Arabic', () => {
    expect(orderMessage(ORDER, 'ar')).toBe(
      ['*طلب جديد من موقع سيتي كوم*', 'الاسم: محمد سمير', 'الهاتف: 01012345678', '', '\u200f1. DGS-F1024 × 2 = 9,998 ج.م', '\u200f2. FS6622 × 1 = السعر عند الطلب', '', '*الإجمالي المبدئي: 9,998 ج.م*'].join('\n'),
    );
  });

  it('includes the note, and follows the language of the page', () => {
    const message = orderMessage({ ...ORDER, note: 'Deliver to Maadi' }, 'en');
    expect(message).toContain('2. FS6622 × 1 = Price on request');
    expect(message).toContain('Notes: Deliver to Maadi\n*Provisional total: 9,998 EGP*');
  });

  it('survives the trip through a WhatsApp link', () => {
    const message = orderMessage({ ...ORDER, note: 'A & B #1 100% + ?' }, 'ar');
    const link = new URL(whatsAppLink('01224077567', message));
    expect(link.origin + link.pathname).toBe('https://wa.me/201224077567');
    expect(link.searchParams.get('text')).toBe(message);
  });
});

describe('phone numbers', () => {
  it.each([
    ['010 1234 5678', '201012345678'],
    ['٠١٠١٢٣٤٥٦٧٨', '201012345678'],
    ['+20 101 234 5678', '201012345678'],
    ['0020 1012345678', '201012345678'],
    ['02 23494014', '20223494014'],
    ['+966 50 123 4567', '966501234567'],
    ['0101234567', null],
    ['12345', null],
    ['call me 01012345678', null],
  ])('reads %s as %s', (typed, expected) => expect(internationalPhone(typed)).toBe(expected));
});
