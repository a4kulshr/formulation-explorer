import { describe, expect, it } from 'vitest';
import { dataset } from '../test/fixtures';
import { DatasetError, parseDataset } from './dataset';

const row = (inputs: object, outputs: object) => ({ inputs, outputs });

describe('parseDataset', () => {
  it('reads the bundled dataset into aligned columns', () => {
    expect(dataset.experiments).toHaveLength(25);
    expect(dataset.inputs).toHaveLength(19);
    expect(dataset.outputs.map((p) => p.name)).toEqual([
      'Viscosity',
      'Cure Time',
      'Elongation',
      'Tensile Strength',
      'Compression Set',
    ]);
    for (const property of [...dataset.inputs, ...dataset.outputs]) {
      expect(property.values).toHaveLength(25);
    }
  });

  it('keeps experiments with the same short label apart', () => {
    const exp56 = dataset.experiments.filter((e) => e.label === 'EXP 56');
    expect(exp56).toHaveLength(3);
    expect(new Set(exp56.map((e) => e.id)).size).toBe(3);
    expect(exp56[0]).toMatchObject({ id: '20170102_EXP_56', date: '2017-01-02' });
  });

  it('records the precision the data was written to', () => {
    const byName = Object.fromEntries(dataset.outputs.map((p) => [p.name, p.decimals]));
    expect(byName).toMatchObject({ Viscosity: 1, 'Cure Time': 2 });
  });

  it('falls back to the raw key when it carries no date', () => {
    const parsed = parseDataset({ 'batch-7': row({ a: 1 }, { b: 2 }) });
    expect(parsed.experiments[0]).toEqual({ id: 'batch-7', label: 'batch-7', date: null });
  });

  it.each([
    ['a non-object', [1, 2, 3], /must be an object/],
    ['no experiments', {}, /no experiments/],
    ['a missing group', { a: { inputs: { x: 1 } } }, /"a" has no "outputs"/],
    ['nothing to plot', { a: { inputs: {}, outputs: {} } }, /at least one input and one output/],
    ['a non-numeric value', { a: row({ x: '1' }, { y: 2 }) }, /"a" needs a numeric input "x"/],
    ['a null value', { a: row({ x: null }, { y: 2 }) }, /numeric input "x"/],
    [
      'a property missing from a later experiment',
      { a: row({ x: 1 }, { y: 2 }), b: row({}, { y: 3 }) },
      /"b" needs a numeric input "x"/,
    ],
    [
      'a property only a later experiment has',
      { a: row({ x: 1 }, { y: 2 }), b: row({ x: 1, z: 4 }, { y: 3 }) },
      /"b" has input "z"/,
    ],
  ])('rejects %s with a message naming the problem', (_label, raw, message) => {
    expect(() => parseDataset(raw)).toThrow(DatasetError);
    expect(() => parseDataset(raw)).toThrow(message);
  });
});
