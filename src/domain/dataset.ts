import { extent, max } from 'd3-array';
import { countDecimals, spread } from './stats';
import type { Dataset, Experiment, Property, PropertyKind } from './types';

export class DatasetError extends Error {
  override name = 'DatasetError';
}

type Row = Record<string, unknown>;

function isRecord(value: unknown): value is Row {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const DATED_KEY = /^(\d{4})(\d{2})(\d{2})_(.+)$/;

function parseExperiment(id: string): Experiment {
  const match = DATED_KEY.exec(id);
  if (match) {
    const [, year, month, day, rest] = match;
    const iso = `${year}-${month}-${day}`;
    if (!Number.isNaN(Date.parse(iso))) {
      return { id, label: rest!.replaceAll('_', ' '), date: iso };
    }
  }
  return { id, label: id, date: null };
}

function readGroup(id: string, entry: unknown, kind: PropertyKind): Row {
  const group = isRecord(entry) ? entry[`${kind}s`] : undefined;
  if (!isRecord(group)) {
    throw new DatasetError(`Experiment "${id}" has no "${kind}s" object.`);
  }
  return group;
}

function buildProperties(
  ids: readonly string[],
  groups: readonly Row[],
  kind: PropertyKind,
): Property[] {
  const names = Object.keys(groups[0] ?? {});
  const known = new Set(names);

  groups.forEach((group, row) => {
    const extra = Object.keys(group).find((name) => !known.has(name));
    if (extra !== undefined) {
      throw new DatasetError(
        `Experiment "${ids[row]}" has ${kind} "${extra}", which "${ids[0]}" does not.`,
      );
    }
  });

  return names.map((name) => {
    const values = groups.map((group, row) => {
      const value = group[name];
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        throw new DatasetError(
          `Experiment "${ids[row]}" needs a numeric ${kind} "${name}", got ${JSON.stringify(value)}.`,
        );
      }
      return value;
    });
    const [lowest = 0, highest = 0] = extent(values);
    return {
      id: `${kind}:${name}`,
      kind,
      name,
      values,
      min: lowest,
      max: highest,
      decimals: max(values, countDecimals) ?? 0,
      spread: spread(values),
    };
  });
}

/** Validates the raw JSON once at the boundary so the rest of the app can trust it. */
export function parseDataset(raw: unknown): Dataset {
  if (!isRecord(raw)) {
    throw new DatasetError('The dataset must be an object keyed by experiment name.');
  }
  const ids = Object.keys(raw);
  if (ids.length === 0) {
    throw new DatasetError('The dataset contains no experiments.');
  }
  const inputs = buildProperties(
    ids,
    ids.map((id) => readGroup(id, raw[id], 'input')),
    'input',
  );
  const outputs = buildProperties(
    ids,
    ids.map((id) => readGroup(id, raw[id], 'output')),
    'output',
  );
  if (inputs.length === 0 || outputs.length === 0) {
    throw new DatasetError('Experiments need at least one input and one output to explore.');
  }

  return { experiments: ids.map(parseExperiment), inputs, outputs };
}
