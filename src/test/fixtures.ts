import raw from '../data/experiments.json';
import { parseDataset } from '../domain/dataset';
import { buildModel } from '../domain/model';

export const dataset = parseDataset(raw);
export const model = buildModel(dataset);

export const outputId = (name: string) => `output:${name}`;

/** Deterministic PRNG so randomised tests fail reproducibly. */
export function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A model built from columns, for cases the bundled dataset does not contain. */
export function modelOf(inputs: Record<string, number[]>, outputs: Record<string, number[]>) {
  const length = Object.values({ ...inputs, ...outputs })[0]?.length ?? 0;
  const pick = (columns: Record<string, number[]>, row: number) =>
    Object.fromEntries(Object.entries(columns).map(([name, values]) => [name, values[row]]));
  const raw = Object.fromEntries(
    Array.from({ length }, (_, row) => [
      `run-${row}`,
      { inputs: pick(inputs, row), outputs: pick(outputs, row) },
    ]),
  );
  return buildModel(parseDataset(raw));
}
