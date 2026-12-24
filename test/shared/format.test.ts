import { describe, expect, it } from 'vitest';
import { money } from '../../src/shared/format.ts';

describe('money', () => {
  it.each([
    [0, '0'], [950, '950'], [4999, '4,999'], [28500, '28,500'], [1234567, '1,234,567'], [1234.5, '1,234.5'], [19.999, '20'], [999.99, '999.99'], [-1500, '-1,500'],
  ])('writes %d as %s', (amount, text) => expect(money(amount)).toBe(text));
});
