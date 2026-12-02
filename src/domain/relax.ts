import type { Evaluation, Miss, Property, Relaxation } from './types';

/**
 * Per bound, the smallest change that lets an experiment through with every other bound untouched.
 * Only an experiment whose single miss is that bound qualifies; an empty result means no one change is enough.
 */
export function suggestRelaxations(
  outputs: readonly Property[],
  evaluations: readonly Evaluation[],
): Relaxation[] {
  const nearestByBound = new Map<string, Miss[]>();

  for (const { misses } of evaluations) {
    if (misses.length !== 1) continue;
    const miss = misses[0]!;
    const key = `${miss.propertyId}|${miss.side}`;
    const group = nearestByBound.get(key);
    if (!group || miss.gap < group[0]!.gap) nearestByBound.set(key, [miss]);
    else if (miss.gap === group[0]!.gap) group.push(miss);
  }

  const spreadById = new Map(outputs.map((property) => [property.id, property.spread]));
  const relative = (miss: Miss) => miss.gap / (spreadById.get(miss.propertyId) ?? 1);

  return [...nearestByBound.values()]
    .sort((a, b) => relative(a[0]!) - relative(b[0]!))
    .map((group) => {
      const { propertyId, side, limit, actual } = group[0]!;
      return { propertyId, side, from: limit, to: actual, unlocks: group.length };
    });
}
