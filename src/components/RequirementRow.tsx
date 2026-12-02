import { scaleLinear } from 'd3-scale';
import { memo, useMemo } from 'react';
import { dodge } from '../domain/dodge';
import { formatValue, tagLetter } from '../domain/format';
import { meets, meetsOthers } from '../domain/spec';
import type { SliderScale } from '../domain/stats';
import { useElementWidth } from '../hooks/useElementWidth';
import { BoundInput } from './BoundInput';
import { DotPlot } from './DotPlot';
import type { Evaluation, Limit, Mark, Property } from '../domain/types';
import type { Linking } from './linking';
import { RangeSlider, THUMB_SIZE } from './RangeSlider';
import styles from './RequirementRow.module.css';
import { TagBadge } from './TagBadge';

const RADIUS = 3.5;
const PITCH = RADIUS * 2 + 1;
const BASELINE_PAD = 7;

interface RequirementRowProps {
  property: Property;
  scale: SliderScale;
  limit: Limit | undefined;
  evaluations: readonly Evaluation[];
  linking: Linking;
  onChange: (propertyId: string, limit: Limit) => void;
}

export const RequirementRow = memo(function RequirementRow({
  property,
  scale,
  limit,
  evaluations,
  linking,
  onChange,
}: RequirementRowProps) {
  const [stripRef, width] = useElementWidth<HTMLDivElement>();
  const min = limit?.min ?? scale.min;
  const max = limit?.max ?? scale.max;
  const active = limit !== undefined;

  // Inset by half a thumb so a dot sits directly above the thumb position that would exclude it.
  const x = useMemo(
    () =>
      scaleLinear()
        .domain([scale.min, scale.max])
        .range([THUMB_SIZE / 2, Math.max(THUMB_SIZE / 2, width - THUMB_SIZE / 2)]),
    [scale, width],
  );

  const { points, height } = useMemo(() => {
    const xs = property.values.map((value) => x(value));
    const rows = dodge(xs, PITCH);
    const height = (Math.max(0, ...rows) + 1) * PITCH + BASELINE_PAD * 2;
    return {
      height,
      points: xs.map((px, i) => ({ x: px, y: height - BASELINE_PAD - rows[i]! * PITCH })),
    };
  }, [property, x]);

  // Hollow dots meet every other limit: they are exactly what widening this range would bring back.
  const marks = useMemo<Mark[]>(
    () =>
      evaluations.map((evaluation) =>
        meets(evaluation) ? 'match' : meetsOthers(evaluation, property.id) ? 'near' : 'out',
      ),
    [evaluations, property.id],
  );

  const detail = useMemo(() => [property.id], [property.id]);
  const picks = [...linking.tags].sort(([, a], [, b]) => a - b);

  return (
    <section className={styles.row} aria-label={property.name}>
      <header className={styles.header}>
        <h3 className={styles.name}>{property.name}</h3>
        {picks.length > 0 && (
          <ul className={styles.picks} aria-label={`${property.name} of the picked experiments`}>
            {picks.map(([row, slot]) => {
              const missed = evaluations[row]?.misses.some((m) => m.propertyId === property.id);
              return (
                <li key={slot} data-missed={missed || undefined}>
                  <TagBadge slot={slot} small />
                  <span className="visually-hidden">{tagLetter(slot)}: </span>
                  {formatValue(property, property.values[row]!)}
                </li>
              );
            })}
          </ul>
        )}
      </header>

      <div ref={stripRef}>
        <DotPlot
          width={width}
          height={height}
          points={points}
          marks={marks}
          radius={RADIUS}
          linking={linking}
          detail={detail}
          label={`${property.name} of each experiment`}
        >
          {active && (
            <rect
              className={styles.window}
              x={x(min) - RADIUS - 1}
              y={0}
              width={x(max) - x(min) + PITCH + 1}
              height={height}
              rx={3}
            />
          )}
        </DotPlot>
      </div>

      <RangeSlider
        scale={scale}
        value={[min, max]}
        label={property.name}
        onChange={([nextMin, nextMax]) => onChange(property.id, { min: nextMin, max: nextMax })}
      />

      <div className={styles.bounds}>
        <BoundInput
          label={`Minimum ${property.name}`}
          value={min}
          decimals={scale.decimals}
          active={limit?.min !== undefined}
          align="start"
          // Typing past the other bound stops at it, as dragging a handle does.
          onCommit={(value) => onChange(property.id, { ...limit, min: Math.min(value, max) })}
        />
        {active && (
          <button className={styles.clear} type="button" onClick={() => onChange(property.id, {})}>
            Clear
            <span className="visually-hidden"> {property.name} target</span>
          </button>
        )}
        <BoundInput
          label={`Maximum ${property.name}`}
          value={max}
          decimals={scale.decimals}
          active={limit?.max !== undefined}
          align="end"
          onCommit={(value) => onChange(property.id, { ...limit, max: Math.max(value, min) })}
        />
      </div>
    </section>
  );
});
