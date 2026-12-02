import type { Mark } from '../domain/types';

export interface Point {
  x: number;
  y: number;
}

export interface Hover {
  row: number;
  /** Viewport position for the tooltip. Omitted when the source already shows the values. */
  anchor?: Point;
  /** Ids of the properties the hovered view is plotting, listed first in the tooltip. */
  detail?: readonly string[];
  /** How many other experiments are drawn at exactly the same spot. */
  hidden?: number;
}

/** Shared by every view so that hovering or selecting in one shows up in all of them. */
export interface Linking {
  marks: readonly Mark[];
  /** Selected rows mapped to their tag slot. */
  tags: ReadonlyMap<number, number>;
  hoveredRow: number | null;
  onHover: (hover: Hover | null) => void;
  onToggle: (row: number) => void;
}

/**
 * The point closest to (x, y) within `reach`, or null. `order` is paint order, and a tie goes
 * to the later entry: the one drawn on top, which is the one the user sees.
 */
export function nearestRow(
  points: readonly (Point | null)[],
  order: readonly number[],
  x: number,
  y: number,
  reach: number,
): number | null {
  let best: number | null = null;
  let bestDistance = reach * reach;
  for (const row of order) {
    const point = points[row];
    if (!point) continue;
    const distance = (point.x - x) ** 2 + (point.y - y) ** 2;
    if (distance <= bestDistance) {
      best = row;
      bestDistance = distance;
    }
  }
  return best;
}

/** Other points sharing a pixel with `row`, which no amount of careful pointing can reach. */
export function countHidden(points: readonly (Point | null)[], row: number): number {
  const target = points[row];
  if (!target) return 0;
  return points.filter(
    (point, other) =>
      other !== row &&
      point &&
      Math.abs(point.x - target.x) < 1 &&
      Math.abs(point.y - target.y) < 1,
  ).length;
}
