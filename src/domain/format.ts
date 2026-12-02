import type { Experiment, Property } from './types';

const formatters = new Map<number, Intl.NumberFormat>();

export function formatNumber(value: number, decimals: number): string {
  let formatter = formatters.get(decimals);
  if (!formatter) {
    formatter = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    formatters.set(decimals, formatter);
  }
  return formatter.format(value);
}

export function formatValue(property: Property, value: number): string {
  return formatNumber(value, property.decimals);
}

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

export function formatDate(experiment: Experiment): string {
  return experiment.date ? dateFormatter.format(new Date(experiment.date)) : '';
}

export function tagLetter(slot: number): string {
  return String.fromCharCode(65 + slot);
}

export function describeGap(property: Property, side: 'min' | 'max', gap: number): string {
  return `${formatNumber(gap, property.decimals)} ${side === 'min' ? 'under' : 'over'}`;
}

const PLAIN_NUMBER = /^-?(\d+|\d{1,3}(,\d{3})+)?(\.\d+)?$/;

/** Reads a typed number, allowing thousands separators as displayed. Anything else is null. */
export function parseNumber(text: string): number | null {
  const trimmed = text.trim();
  if (!/\d/.test(trimmed) || !PLAIN_NUMBER.test(trimmed)) return null;
  return Number(trimmed.replaceAll(',', ''));
}
