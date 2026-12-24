import { HTTPException } from 'hono/http-exception';

/** An error whose Arabic message is safe to show to the person. */
export class HttpError extends HTTPException {
  constructor(status: 400 | 401 | 403 | 404 | 409 | 413 | 415 | 429, message: string) {
    super(status, { message });
  }
}

export function object(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new HttpError(400, 'بيانات غير صالحة');
  return value as Record<string, unknown>;
}

export function text(value: unknown, label: string, { max, required = false }: { max: number; required?: boolean }): string {
  if (typeof value !== 'string') throw new HttpError(400, `${label}: قيمة غير صالحة`);
  const trimmed = value.trim();
  if (required && !trimmed) throw new HttpError(400, `${label}: مطلوب`);
  if (trimmed.length > max) throw new HttpError(400, `${label}: أطول من ${max} حرف`);
  return trimmed;
}

export function integer(value: unknown, label: string, { min = 0, max = 1_000_000 } = {}): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) throw new HttpError(400, `${label}: اكتب عددًا صحيحًا`);
  return value;
}

export function amount(value: unknown, label: string): number | null {
  if (value === null) return null;
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0 || value > 100_000_000) throw new HttpError(400, `${label}: اكتب سعرًا أكبر من صفر`);
  return Math.round(value * 100) / 100;
}

export function flag(value: unknown, label: string): boolean {
  if (typeof value !== 'boolean') throw new HttpError(400, `${label}: قيمة غير صالحة`);
  return value;
}

export function list<T>(value: unknown, label: string, max: number, read: (item: unknown) => T): T[] {
  if (!Array.isArray(value) || value.length > max) throw new HttpError(400, `${label}: قائمة غير صالحة`);
  return value.map(read);
}
