import { describe, expect, it } from 'vitest';
import { dataset } from '../test/fixtures';
import { countDecimals, sliderScale, spread } from './stats';

describe('sliderScale', () => {
  it.each(dataset.outputs)('covers every $name value on a step no finer than the data', (p) => {
    const scale = sliderScale(p.min, p.max, p.decimals);
    expect(scale.min).toBeLessThanOrEqual(p.min);
    expect(scale.max).toBeGreaterThanOrEqual(p.max);
    expect(scale.step).toBeGreaterThanOrEqual(10 ** -p.decimals);
    expect((scale.max - scale.min) / scale.step).toBeLessThanOrEqual(400);
  });

  it('still has room to move when every value is the same', () => {
    const scale = sliderScale(5, 5, 1);
    expect(scale.max).toBeGreaterThan(scale.min);
  });
});

describe('spread', () => {
  it('is not stretched by outliers', () => {
    expect(spread([1, 2, 3, 4, 5, 1000])).toBeLessThan(10);
  });

  it('never returns zero, so a gap can always be divided by it', () => {
    expect(spread([7, 7, 7])).toBe(1);
    expect(spread([])).toBe(1);
    expect(spread([0, 0, 0, 0, 0, 0, 0, 9])).toBe(9);
  });
});

describe('countDecimals', () => {
  it.each([
    [12, 0],
    [11.2, 1],
    [3.26, 2],
    [0.12345, 5],
    [1.5e-7, 8],
    [1e21, 0],
  ])('%s has %s', (value, expected) => {
    expect(countDecimals(value)).toBe(expected);
  });
});
