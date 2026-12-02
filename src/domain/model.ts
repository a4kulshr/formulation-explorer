import { amountDomain, groupByFamily, type Family } from './families';
import { sliderScale, type SliderScale } from './stats';
import type { Dataset, Property } from './types';

/** Everything derived from the dataset alone, computed once. */
export interface Model {
  dataset: Dataset;
  properties: ReadonlyMap<string, Property>;
  scales: ReadonlyMap<string, SliderScale>;
  families: readonly Family[];
  /** Per input, the range its amounts are drawn against. */
  amountDomains: ReadonlyMap<string, readonly [number, number]>;
  /** Inputs where an amount of zero means "left out of the recipe". */
  optional: ReadonlySet<string>;
  rowById: ReadonlyMap<string, number>;
}

export function buildModel(dataset: Dataset): Model {
  const families = groupByFamily(dataset.inputs);
  const amountDomains = new Map<string, readonly [number, number]>();
  const optional = new Set<string>();

  for (const family of families) {
    const shared = family.sharedScale ? amountDomain(family.properties, family.ingredient) : null;
    for (const property of family.properties) {
      amountDomains.set(property.id, shared ?? amountDomain([property], family.ingredient));
      if (family.ingredient && property.min === 0) optional.add(property.id);
    }
  }

  return {
    dataset,
    properties: new Map(
      [...dataset.outputs, ...dataset.inputs].map((property) => [property.id, property]),
    ),
    scales: new Map(
      dataset.outputs.map((property) => [
        property.id,
        sliderScale(property.min, property.max, property.decimals),
      ]),
    ),
    families,
    amountDomains,
    optional,
    rowById: new Map(dataset.experiments.map((experiment, row) => [experiment.id, row])),
  };
}
