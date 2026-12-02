import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../test/fixtures';
import { dodge } from './dodge';

describe('dodge', () => {
  it('keeps well-separated marks on the baseline', () => {
    expect(dodge([0, 10, 20], 8)).toEqual([0, 0, 0]);
  });

  it('stacks identical positions', () => {
    expect(dodge([5, 5, 5], 8).sort()).toEqual([0, 1, 2]);
  });

  it('never puts two marks closer than the spacing in one row', () => {
    const random = mulberry32(7);
    const positions = Array.from({ length: 200 }, () => random() * 120);
    const rows = dodge(positions, 8);
    for (let i = 0; i < positions.length; i++) {
      for (let j = i + 1; j < positions.length; j++) {
        if (rows[i] === rows[j]) {
          expect(Math.abs(positions[i]! - positions[j]!)).toBeGreaterThanOrEqual(8);
        }
      }
    }
  });

  it('skips positions that are not finite', () => {
    expect(dodge([Number.NaN, 4, Number.NaN], 8)).toEqual([-1, 0, -1]);
    expect(dodge([], 8)).toEqual([]);
  });
});
