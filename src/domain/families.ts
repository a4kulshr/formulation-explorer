import type { Property } from './types';

interface FamilyRule {
  label: string;
  test: RegExp;
  /** Ingredients can be left out of a recipe; a process condition at zero is still a setting. */
  ingredient: boolean;
}

// The only dataset-specific knowledge in the app. Anything unmatched lands in
// "Other inputs", so a new input still shows up without a code change.
const RULES: readonly FamilyRule[] = [
  { label: 'Polymers', test: /^polymer/i, ingredient: true },
  { label: 'Carbon black', test: /^carbon black/i, ingredient: true },
  { label: 'Silica fillers', test: /^silica/i, ingredient: true },
  { label: 'Plasticizers', test: /^plasticizer/i, ingredient: true },
  { label: 'Additives', test: /^(antioxidant|coloring pigment)/i, ingredient: true },
  { label: 'Co-agents', test: /^co-agent/i, ingredient: true },
  { label: 'Curing agents', test: /^curing agent/i, ingredient: true },
  { label: 'Process conditions', test: /temperature/i, ingredient: false },
];

const FALLBACK: FamilyRule = { label: 'Other inputs', test: /(?:)/, ingredient: false };

export interface Family {
  label: string;
  properties: Property[];
  ingredient: boolean;
  /** Members of a known family are alternatives to each other, so their amounts share one scale. */
  sharedScale: boolean;
}

export function groupByFamily(inputs: readonly Property[]): Family[] {
  const families = new Map<FamilyRule, Property[]>([...RULES, FALLBACK].map((rule) => [rule, []]));
  for (const property of inputs) {
    const rule = RULES.find((candidate) => candidate.test.test(property.name)) ?? FALLBACK;
    families.get(rule)!.push(property);
  }
  return [...families]
    .filter(([, properties]) => properties.length > 0)
    .map(([rule, properties]) => ({
      label: rule.label,
      properties,
      ingredient: rule.ingredient,
      sharedScale: rule !== FALLBACK,
    }));
}

/** The range bars are drawn against: from zero for ingredients, else the range of the data. */
export function amountDomain(
  properties: readonly Property[],
  fromZero: boolean,
): readonly [number, number] {
  const max = Math.max(...properties.map((property) => property.max));
  const min = fromZero ? 0 : Math.min(...properties.map((property) => property.min));
  return [min, max];
}
