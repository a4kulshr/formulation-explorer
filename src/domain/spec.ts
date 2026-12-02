import { clamp, roundTo, type SliderScale } from './stats';
import type { Evaluation, Limit, Miss, Property, Side, Spec } from './types';

export const SIDES: readonly Side[] = ['min', 'max'];

export function isActive(limit: Limit | undefined): limit is Limit {
  return limit?.min !== undefined || limit?.max !== undefined;
}

export function countActive(spec: Spec): number {
  return Object.values(spec).filter(isActive).length;
}

/**
 * Brings a limit onto the slider's range. A bound at either end of the slider is dropped:
 * it can exclude nothing, and dropping it keeps "no limit" a single state.
 */
export function normalizeLimit(limit: Limit, scale: SliderScale): Limit {
  const tidy = (value: number | undefined) =>
    value === undefined || !Number.isFinite(value)
      ? undefined
      : roundTo(clamp(value, scale.min, scale.max), scale.decimals);

  let min = tidy(limit.min);
  let max = tidy(limit.max);
  if (min !== undefined && max !== undefined && min > max) [min, max] = [max, min];

  const next: Limit = {};
  if (min !== undefined && min > scale.min) next.min = min;
  if (max !== undefined && max < scale.max) next.max = max;
  return next;
}

export function withLimit(spec: Spec, propertyId: string, limit: Limit): Spec {
  const next: Record<string, Limit> = { ...spec };
  if (isActive(limit)) next[propertyId] = limit;
  else delete next[propertyId];
  return next;
}

function missFor(property: Property, limit: Limit, actual: number): Miss | null {
  // Bounds are inclusive: an experiment sitting exactly on a limit meets it.
  if (limit.min !== undefined && actual < limit.min) {
    return {
      propertyId: property.id,
      side: 'min',
      limit: limit.min,
      actual,
      gap: limit.min - actual,
    };
  }
  if (limit.max !== undefined && actual > limit.max) {
    return {
      propertyId: property.id,
      side: 'max',
      limit: limit.max,
      actual,
      gap: actual - limit.max,
    };
  }
  return null;
}

/** Checks every experiment against the spec. The result is aligned with the dataset rows. */
export function evaluate(outputs: readonly Property[], spec: Spec, count: number): Evaluation[] {
  const limited = outputs
    .filter((property) => isActive(spec[property.id]))
    .map((property) => ({ property, limit: spec[property.id]! }));

  return Array.from({ length: count }, (_, row) => {
    const misses: Miss[] = [];
    let distance = 0;
    for (const { property, limit } of limited) {
      const miss = missFor(property, limit, property.values[row]!);
      if (miss) {
        misses.push(miss);
        distance += miss.gap / property.spread;
      }
    }
    return { misses, distance };
  });
}

/** Rows ordered closest to the spec first. Dataset order breaks ties, so equal rows never shuffle. */
export function byCloseness(evaluations: readonly Evaluation[]): number[] {
  return evaluations
    .map((_, row) => row)
    .sort((a, b) => evaluations[a]!.distance - evaluations[b]!.distance || a - b);
}

export function meets(evaluation: Evaluation): boolean {
  return evaluation.misses.length === 0;
}

/** True when the experiment meets every limit except, possibly, the one on `propertyId`. */
export function meetsOthers(evaluation: Evaluation, propertyId: string): boolean {
  return evaluation.misses.every((miss) => miss.propertyId === propertyId);
}
