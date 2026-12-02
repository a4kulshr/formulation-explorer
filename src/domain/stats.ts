import { quantileSorted, tickStep } from 'd3-array';

export function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

const MAX_DECIMALS = 12;

/** Decimal places a number was written with, read from its shortest text form. */
export function countDecimals(value: number): number {
  const [mantissa = '', exponent = '0'] = String(value).split('e');
  const written = mantissa.includes('.') ? mantissa.length - mantissa.indexOf('.') - 1 : 0;
  return clamp(written - Number(exponent), 0, MAX_DECIMALS);
}

/** Interquartile range, so a couple of outliers cannot shrink every other gap. Never zero. */
export function spread(values: readonly number[]): number {
  if (values.length === 0) return 1;
  const sorted = [...values].sort((a, b) => a - b);
  const iqr = (quantileSorted(sorted, 0.75) ?? 0) - (quantileSorted(sorted, 0.25) ?? 0);
  if (iqr > 0) return iqr;
  const range = sorted[sorted.length - 1]! - sorted[0]!;
  return range > 0 ? range : 1;
}

export interface SliderScale {
  min: number;
  max: number;
  step: number;
  decimals: number;
}

const TARGET_STEPS = 200;

/** A slider range that covers every data value, with a step no finer than the data. */
export function sliderScale(dataMin: number, dataMax: number, decimals: number): SliderScale {
  const finest = 10 ** -decimals;
  const step =
    dataMax > dataMin ? Math.max(tickStep(dataMin, dataMax, TARGET_STEPS), finest) : finest;
  const min = roundTo(Math.floor(dataMin / step) * step, decimals);
  const max = roundTo(Math.ceil(dataMax / step) * step, decimals);
  return { min, max: max > min ? max : roundTo(min + step, decimals), step, decimals };
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
