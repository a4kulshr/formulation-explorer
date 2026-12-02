import { useMemo, type MouseEvent, type ReactNode } from 'react';
import { tagLetter } from '../domain/format';
import styles from './DotPlot.module.css';
import type { Mark } from '../domain/types';
import { countHidden, nearestRow, type Linking, type Point } from './linking';

const HIT_REACH = 14;
const TAG_RADIUS = 7.5;
const DRAW_ORDER: Record<Mark, number> = { out: 0, near: 1, match: 2 };

interface DotPlotProps {
  width: number;
  height: number;
  /** One entry per experiment; null where this view has nothing to draw for it. */
  points: readonly (Point | null)[];
  /** Overrides the shared marks, for views that need the "near" state. */
  marks?: readonly Mark[];
  radius: number;
  linking: Linking;
  detail: readonly string[];
  label: string;
  /** Dense strips have no room for letters, so they mark selected experiments by colour alone. */
  letters?: boolean;
  /** Axes and other decoration, drawn underneath the dots. */
  children?: ReactNode;
}

/** The one dot renderer: every chart is the same experiments drawn at different positions. */
export function DotPlot({
  width,
  height,
  points,
  marks: ownMarks,
  radius,
  linking,
  detail,
  label,
  letters = false,
  children,
}: DotPlotProps) {
  const { tags, hoveredRow, onHover, onToggle } = linking;
  const marks = ownMarks ?? linking.marks;

  // Paint quiet marks first so matches, tags and the hovered dot are never buried.
  const order = useMemo(() => {
    const rank = (row: number) =>
      row === hoveredRow ? 4 : tags.has(row) ? 3 : DRAW_ORDER[marks[row] ?? 'out'];
    return points
      .map((_, row) => row)
      .filter((row) => points[row])
      .sort((a, b) => rank(a) - rank(b));
  }, [points, marks, tags, hoveredRow]);

  const locate = (event: MouseEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return nearestRow(points, order, event.clientX - box.left, event.clientY - box.top, HIT_REACH);
  };

  const handleMove = (event: MouseEvent<SVGSVGElement>) => {
    const row = locate(event);
    if (row === null) return onHover(null);
    onHover({
      row,
      anchor: { x: event.clientX, y: event.clientY },
      detail,
      hidden: countHidden(points, row),
    });
  };

  const handleClick = (event: MouseEvent<SVGSVGElement>) => {
    const row = locate(event);
    if (row !== null) onToggle(row);
  };

  if (width <= 0) return null;

  return (
    <svg
      className={styles.plot}
      width={width}
      height={height}
      role="img"
      aria-label={label}
      data-pointing={hoveredRow !== null && points[hoveredRow] ? '' : undefined}
      onPointerMove={handleMove}
      onPointerLeave={() => onHover(null)}
      onClick={handleClick}
    >
      {children}
      {order.map((row) => {
        const { x, y } = points[row]!;
        const slot = tags.get(row);
        const mark = marks[row] ?? 'out';
        const hovered = row === hoveredRow;

        if (slot !== undefined && letters) {
          return (
            <g
              key={row}
              className={styles.tag}
              data-mark={mark}
              data-hovered={hovered || undefined}
            >
              <circle cx={x} cy={y} r={TAG_RADIUS} />
              <text x={x} y={y}>
                {tagLetter(slot)}
              </text>
            </g>
          );
        }
        return (
          <circle
            key={row}
            className={styles.dot}
            data-mark={mark}
            data-tagged={slot !== undefined || undefined}
            data-hovered={hovered || undefined}
            cx={x}
            cy={y}
            r={hovered ? radius + 1.5 : slot !== undefined ? radius + 1 : radius}
          />
        );
      })}
    </svg>
  );
}
