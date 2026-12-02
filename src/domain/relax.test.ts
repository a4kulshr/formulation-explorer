import { describe, expect, it } from 'vitest';
import { dataset, model, modelOf, mulberry32, outputId } from '../test/fixtures';
import type { Model } from './model';
import { suggestRelaxations } from './relax';
import { evaluate, meets } from './spec';
import { createReducer, initialState } from './state';
import type { Limit, Spec } from './types';

/** Drives targets through the reducer, so suggestions are checked exactly as the app applies them. */
function explorer(m: Model, limits: Record<string, Limit>) {
  const reducer = createReducer(m);
  let state = initialState(m);
  const apply = (propertyId: string, limit: Limit) => {
    state = reducer(state, { type: 'setLimit', propertyId, limit });
  };
  const evaluations = () => evaluate(m.dataset.outputs, state.spec, m.dataset.experiments.length);

  for (const [propertyId, limit] of Object.entries(limits)) apply(propertyId, limit);
  return {
    spec: (): Spec => state.spec,
    apply,
    matches: () => evaluations().filter(meets).length,
    relaxations: () => suggestRelaxations(m.dataset.outputs, evaluations()),
  };
}

function randomLimits(random: () => number): Record<string, Limit> {
  const limits: Record<string, Limit> = {};
  for (const property of dataset.outputs) {
    const scale = model.scales.get(property.id)!;
    const at = () => scale.min + random() * (scale.max - scale.min);
    const roll = random();
    if (roll < 0.35) limits[property.id] = { min: at() };
    else if (roll < 0.7) limits[property.id] = { max: at() };
    else if (roll < 0.8) limits[property.id] = { min: at(), max: at() };
  }
  return limits;
}

describe('suggestRelaxations', () => {
  it('offers the nearest experiment on each side of an empty range', () => {
    const tensile = outputId('Tensile Strength');
    // The data has 15.1 and 15.5 but nothing in between.
    const { relaxations } = explorer(model, { [tensile]: { min: 15.2, max: 15.4 } });
    expect(relaxations()).toEqual([
      { propertyId: tensile, side: 'min', from: 15.2, to: 15.1, unlocks: 1 },
      { propertyId: tensile, side: 'max', from: 15.4, to: 15.5, unlocks: 1 },
    ]);
  });

  it('counts every experiment tied at the new limit', () => {
    const tensile = outputId('Tensile Strength');
    // Two experiments share tensile 13.2; a bound just above it must unlock both.
    const { relaxations } = explorer(model, { [tensile]: { min: 13.3, max: 13.8 } });
    const lower = relaxations().find((r) => r.side === 'min')!;
    expect(lower).toMatchObject({ to: 13.2, unlocks: 2 });
  });

  it('returns nothing when every experiment misses two or more limits', () => {
    const atLeast5 = { min: 5 };
    const targets = (names: string[]) =>
      Object.fromEntries(names.map((name) => [`output:${name}`, atLeast5]));

    // Row 0 misses a and b; row 1 misses only c, so c is the one fixable limit.
    const fixable = modelOf({ dose: [1, 2] }, { a: [1, 9], b: [1, 9], c: [9, 1] });
    const one = explorer(fixable, targets(['a', 'b', 'c']));
    expect(one.relaxations().map((r) => r.propertyId)).toEqual(['output:c']);

    // With d added, row 1 misses two as well: no single change can help.
    const stuck = modelOf({ dose: [1, 2] }, { a: [1, 9], b: [1, 9], c: [9, 1], d: [9, 1] });
    const none = explorer(stuck, targets(['a', 'b', 'c', 'd']));
    expect(none.matches()).toBe(0);
    expect(none.relaxations()).toEqual([]);
  });

  it('keeps its promise for values recorded to many decimal places', () => {
    const m = modelOf({ dose: [1, 2, 3] }, { yield: [0.12345, 0.5, 0.9] });
    const run = explorer(m, { 'output:yield': { min: 0.2, max: 0.4 } });
    expect(run.matches()).toBe(0);

    for (const relaxation of run.relaxations()) {
      const fixed = explorer(m, { 'output:yield': { min: 0.2, max: 0.4 } });
      fixed.apply(relaxation.propertyId, {
        ...fixed.spec()[relaxation.propertyId],
        [relaxation.side]: relaxation.to,
      });
      expect(fixed.matches()).toBe(relaxation.unlocks);
    }
  });

  it('only ever promises what applying the suggestion delivers', () => {
    const random = mulberry32(20170102);
    let checked = 0;
    let deadEnds = 0;

    for (let trial = 0; trial < 2000; trial++) {
      const limits = randomLimits(random);
      const run = explorer(model, limits);
      if (run.matches() > 0) continue;

      const relaxations = run.relaxations();
      if (relaxations.length === 0) deadEnds++;

      for (const relaxation of relaxations) {
        const fixed = explorer(model, limits);
        fixed.apply(relaxation.propertyId, {
          ...fixed.spec()[relaxation.propertyId],
          [relaxation.side]: relaxation.to,
        });
        expect(fixed.matches()).toBe(relaxation.unlocks);
        expect(relaxation.unlocks).toBeGreaterThan(0);
        checked++;
      }
    }
    // Guard against the loop silently testing nothing.
    expect(checked).toBeGreaterThan(150);
    expect(deadEnds).toBeGreaterThan(0);
  });
});
