import { describe, expect, it } from 'vitest';
import { parseNumber } from './format';

describe('parseNumber', () => {
  it.each([
    ['12', 12],
    ['3.26', 3.26],
    ['.5', 0.5],
    ['-4', -4],
    ['  2,160.0 ', 2160],
    ['1,234,567', 1234567],
  ])('reads %j as %s', (text, expected) => {
    expect(parseNumber(text)).toBe(expected);
  });

  it.each(['', ' ', 'abc', '3,5', '1,23', '0x3', '1e3', '1.2.3', '-', '.', '12 kg'])(
    'rejects %j rather than guess',
    (text) => {
      expect(parseNumber(text)).toBeNull();
    },
  );
});
