import { describe, expect, it } from 'vitest';
import { dataset, model, outputId } from '../test/fixtures';
import { evaluate, meets, meetsOthers, normalizeLimit, withLimit } from './spec';
import type { Spec } from './types';

const TENSILE = outputId('Tensile Strength');
const COMPRESSION = outputId('Compression Set');
const count = dataset.experiments.length;
const matching = (spec: Spec) => evaluate(dataset.outputs, spec, count).filter(meets).length;

describe('evaluate', () => {
  it('passes everything when there are no limits', () => {
    const evaluations = evaluate(dataset.outputs, {}, count);
    expect(evaluations).toHaveLength(count);
    expect(evaluations.every((e) => meets(e) && e.distance === 0)).toBe(true);
  });

  it('treats a value sitting exactly on a limit as meeting it', () => {
    // 13.2 appears twice in the data; both must survive an inclusive bound on either side.
    expect(matching({ [TENSILE]: { min: 13.2, max: 13.2 } })).toBe(2);
  });

  it('intersects limits across properties', () => {
    const tensile = matching({ [TENSILE]: { min: 12 } });
    const both = matching({ [TENSILE]: { min: 12 }, [COMPRESSION]: { max: 55 } });
    expect(both).toBeGreaterThan(0);
    expect(both).toBeLessThan(tensile);
  });

  it('reports which side was missed and by how much', () => {
    const spec = { [TENSILE]: { min: 12 }, [COMPRESSION]: { max: 55 } };
    const worst = evaluate(dataset.outputs, spec, count).find((e) => e.misses.length === 2)!;
    const [tensile, compression] = worst.misses;
    expect(tensile).toMatchObject({ propertyId: TENSILE, side: 'min', limit: 12 });
    expect(tensile!.gap).toBeCloseTo(12 - tensile!.actual);
    expect(compression).toMatchObject({ propertyId: COMPRESSION, side: 'max', limit: 55 });
    expect(worst.distance).toBeGreaterThan(0);
  });

  it('ignores limits on properties the dataset does not have', () => {
    expect(matching({ 'output:Hardness': { min: 1e9 } })).toBe(count);
  });
});

describe('meetsOthers', () => {
  it('is true when the only miss is on the property in question', () => {
    const spec = { [TENSILE]: { min: 14 }, [COMPRESSION]: { max: 55 } };
    const evaluations = evaluate(dataset.outputs, spec, count);
    const onlyTensile = evaluations.filter((e) => !meets(e) && meetsOthers(e, TENSILE));
    expect(onlyTensile.length).toBeGreaterThan(0);
    expect(onlyTensile.every((e) => e.misses.every((m) => m.propertyId === TENSILE))).toBe(true);
  });
});

describe('normalizeLimit', () => {
  const scale = model.scales.get(TENSILE)!;

  it('drops bounds that sit at or beyond the edge of the data', () => {
    expect(normalizeLimit({ min: scale.min, max: scale.max }, scale)).toEqual({});
    expect(normalizeLimit({ min: -100, max: 1e6 }, scale)).toEqual({});
  });

  it('swaps a crossed pair instead of producing an impossible range', () => {
    expect(normalizeLimit({ min: 13, max: 10 }, scale)).toEqual({ min: 10, max: 13 });
  });

  it('discards values that are not numbers', () => {
    expect(normalizeLimit({ min: Number.NaN, max: Number.POSITIVE_INFINITY }, scale)).toEqual({});
  });

  it('rounds away floating-point noise', () => {
    expect(normalizeLimit({ min: 0.1 + 0.2 + 10 }, scale)).toEqual({ min: 10.3 });
  });
});

describe('withLimit', () => {
  it('removes the entry when the limit is empty, keeping the spec minimal', () => {
    const spec = withLimit({ [TENSILE]: { min: 12 } }, TENSILE, {});
    expect(spec).toEqual({});
  });
});
