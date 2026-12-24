import { westernDigits } from './format.ts';

/** Takes plain digits, as dialled in Egypt. */
export const isEgyptianMobile = (digits: string): boolean => /^01[0125]\d{8}$/.test(digits);

/** "010 1234 5678" or "+20 10 1234 5678" -> "201012345678". Returns null when it cannot be a phone number. */
export function internationalPhone(input: string): string | null {
  const text = westernDigits(input).trim();
  if (/[^\d\s()+.-]/.test(text)) return null;
  const digits = text.replace(/\D/g, '');
  if (isEgyptianMobile(digits)) return `2${digits}`;
  if (/^(?:0020|20)1[0125]\d{8}$/.test(digits)) return digits.replace(/^00/, '');
  if (/^0[2-9]\d{7,8}$/.test(digits)) return `2${digits}`; // Egyptian landline
  if (/^(?:\+|00)/.test(text)) {
    const foreign = digits.replace(/^00/, '');
    return foreign.length >= 9 && foreign.length <= 15 && !foreign.startsWith('20') ? foreign : null;
  }
  return null;
}

export const whatsAppLink = (phone: string, message?: string): string =>
  `https://wa.me/${internationalPhone(phone) ?? phone.replace(/\D/g, '')}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
