import { describe, expect, it } from 'vitest';
import { dataset, model, outputId } from '../test/fixtures';
import { createReducer, initialState, MAX_SELECTED, type ExplorerState } from './state';
import { decodeState, encodeState } from './urlState';

const reducer = createReducer(model);
const start = initialState(model);
const ids = dataset.experiments.map((e) => e.id);
const select = (state: ExplorerState, ...picked: string[]) =>
  picked.reduce((s, id) => reducer(s, { type: 'toggleSelected', id }), state);

describe('selection', () => {
  it('toggles an experiment on and off', () => {
    const on = select(start, ids[0]!);
    expect(on.selected).toEqual([{ id: ids[0], slot: 0 }]);
    expect(select(on, ids[0]!).selected).toEqual([]);
  });

  it('reuses the freed tag instead of renaming the others', () => {
    const three = select(start, ids[0]!, ids[1]!, ids[2]!);
    const afterDrop = select(three, ids[1]!, ids[3]!);
    expect(afterDrop.selected).toEqual([
      { id: ids[0], slot: 0 },
      { id: ids[2], slot: 2 },
      { id: ids[3], slot: 1 },
    ]);
  });

  it('replaces the oldest pick once full, leaving the rest tagged as they were', () => {
    const full = select(start, ids[0]!, ids[1]!, ids[2]!, ids[3]!);
    expect(full.selected).toHaveLength(MAX_SELECTED);
    expect(full.selected).toEqual([
      { id: ids[1], slot: 1 },
      { id: ids[2], slot: 2 },
      { id: ids[3], slot: 0 },
    ]);
  });

  it('ignores ids that are not in the dataset', () => {
    expect(select(start, 'nope')).toBe(start);
  });
});

describe('limits and axes', () => {
  it('stores a normalised limit and removes it when widened back out', () => {
    const tensile = outputId('Tensile Strength');
    const limited = reducer(start, { type: 'setLimit', propertyId: tensile, limit: { min: 12 } });
    expect(limited.spec).toEqual({ [tensile]: { min: 12 } });
    const cleared = reducer(limited, { type: 'setLimit', propertyId: tensile, limit: { min: 0 } });
    expect(cleared.spec).toEqual({});
  });

  it('swaps the chart axes', () => {
    const swapped = reducer(start, { type: 'swapAxes' });
    expect([swapped.xId, swapped.yId]).toEqual([start.yId, start.xId]);
  });

  it('refuses unknown properties', () => {
    expect(reducer(start, { type: 'setLimit', propertyId: 'output:x', limit: { min: 1 } })).toBe(
      start,
    );
    expect(reducer(start, { type: 'setAxis', axis: 'x', propertyId: 'input:x' })).toBe(start);
  });
});

describe('URL state', () => {
  it('is empty for the default view', () => {
    expect(encodeState(start, model)).toBe('');
  });

  it('round-trips limits, axes and selection', () => {
    let state = reducer(start, {
      type: 'setLimit',
      propertyId: outputId('Tensile Strength'),
      limit: { min: 12, max: 14.5 },
    });
    state = reducer(state, {
      type: 'setLimit',
      propertyId: outputId('Cure Time'),
      limit: { max: 3.2 },
    });
    state = reducer(state, { type: 'setAxis', axis: 'y', propertyId: 'input:Plasticizer 2' });
    state = select(state, ids[4]!, ids[9]!);
    expect(decodeState(encodeState(state, model), model)).toEqual(state);
  });

  it.each([
    ['unknown keys', '?foo=bar&min.Hardness=4'],
    ['unparseable numbers', '?min.Tensile+Strength=abc&max.Cure+Time='],
    ['out-of-range numbers', '?min.Viscosity=-5&max.Viscosity=1e12'],
    ['unknown axes and experiments', '?x=output:Nope&y=&pick.A=ghost&pick.B='],
    ['unknown tag letters', `?pick.Z=${ids[0]}&pick.=${ids[1]}&pick.AB=${ids[2]}`],
    ['garbage', '?%%%=&&&=&pick.A'],
  ])('falls back to defaults for %s', (_label, search) => {
    expect(decodeState(search, model)).toEqual(start);
  });

  it('keeps each experiment under its letter after one in the middle is dropped', () => {
    const three = select(start, ids[0]!, ids[1]!, ids[2]!);
    const withoutB = select(three, ids[1]!);
    const restored = decodeState(encodeState(withoutB, model), model);
    expect(restored.selected).toEqual([
      { id: ids[0], slot: 0 },
      { id: ids[2], slot: 2 },
    ]);
  });

  it('remembers which pick is oldest, so the next one replaces the right experiment', () => {
    const rolled = select(start, ids[0]!, ids[1]!, ids[2]!, ids[3]!);
    const restored = decodeState(encodeState(rolled, model), model);
    expect(restored).toEqual(rolled);
    expect(select(restored, ids[4]!).selected.map((p) => p.id)).toEqual([ids[2], ids[3], ids[4]]);
  });

  it('repairs what it can from a hand-edited link', () => {
    const state = decodeState(
      `?min.Tensile+Strength=14&max.Tensile+Strength=12&pick.A=${ids[0]}&pick.A=${ids[1]}&pick.B=${ids[0]}&pick.C=${ids[2]}`,
      model,
    );
    expect(state.spec).toEqual({ [outputId('Tensile Strength')]: { min: 12, max: 14 } });
    expect(state.selected).toEqual([
      { id: ids[0], slot: 0 },
      { id: ids[2], slot: 2 },
    ]);
  });
});
