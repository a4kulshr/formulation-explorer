export type PropertyKind = 'input' | 'output';

/** One measured or controlled quantity, stored as a column aligned with `Dataset.experiments`. */
export interface Property {
  /** Unique across inputs and outputs, e.g. `output:Viscosity`. */
  id: string;
  kind: PropertyKind;
  name: string;
  values: readonly number[];
  min: number;
  max: number;
  /** Decimal places the source data was recorded to. */
  decimals: number;
  /** Yardstick for comparing gaps across properties with different units. */
  spread: number;
}

export interface Experiment {
  /** The raw dataset key. Short labels repeat across dates, so this is the only safe identity. */
  id: string;
  label: string;
  /** ISO date parsed from the key, when the key carries one. */
  date: string | null;
}

export interface Dataset {
  experiments: readonly Experiment[];
  inputs: readonly Property[];
  outputs: readonly Property[];
}

export interface Limit {
  min?: number;
  max?: number;
}

export type Side = keyof Limit;

/** Limits keyed by output property id. A missing key or bound means "no limit". */
export type Spec = Readonly<Record<string, Limit>>;

export interface Miss {
  propertyId: string;
  side: Side;
  limit: number;
  actual: number;
  /** Always positive: how far `actual` sits outside `limit`. */
  gap: number;
}

export interface Evaluation {
  misses: readonly Miss[];
  /** Sum of gaps, each divided by its property's spread. 0 means every limit is met. */
  distance: number;
}

/** How an experiment stands: meets every limit, meets all but the one being looked at, or neither. */
export type Mark = 'match' | 'near' | 'out';

export interface Relaxation {
  propertyId: string;
  side: Side;
  from: number;
  to: number;
  /** Experiments that meet the spec once this single bound moves to `to`. */
  unlocks: number;
}
