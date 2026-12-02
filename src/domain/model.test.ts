import { describe, expect, it } from 'vitest';
import { model, modelOf } from '../test/fixtures';

describe('buildModel', () => {
  it('groups the bundled inputs into their families', () => {
    expect(model.families.map((family) => [family.label, family.properties.length])).toEqual([
      ['Polymers', 4],
      ['Carbon black', 2],
      ['Silica fillers', 2],
      ['Plasticizers', 3],
      ['Additives', 2],
      ['Co-agents', 3],
      ['Curing agents', 2],
      ['Process conditions', 1],
    ]);
  });

  it('gives the members of a family one amount scale', () => {
    const [p1, p2] = model.families.find((family) => family.label === 'Plasticizers')!.properties;
    expect(model.amountDomains.get(p1!.id)).toEqual(model.amountDomains.get(p2!.id));
    expect(model.amountDomains.get(p1!.id)![0]).toBe(0);
  });

  it('treats zero as "left out" for ingredients only', () => {
    const m = modelOf(
      { 'Polymer 1': [0, 10], 'Chamber Temperature': [0, 80], Additive: [0, 2] },
      { strength: [1, 2] },
    );
    expect([...m.optional]).toEqual(['input:Polymer 1']);
    // A condition is drawn across its own range, an ingredient from zero.
    expect(m.amountDomains.get('input:Chamber Temperature')).toEqual([0, 80]);
    expect(m.families.map((family) => family.label)).toEqual([
      'Polymers',
      'Process conditions',
      'Other inputs',
    ]);
  });

  it('gives each unrecognised input its own scale', () => {
    const m = modelOf({ Pressure: [900, 1100], pH: [6, 8] }, { strength: [1, 2] });
    expect(m.amountDomains.get('input:Pressure')).toEqual([900, 1100]);
    expect(m.amountDomains.get('input:pH')).toEqual([6, 8]);
  });
});
