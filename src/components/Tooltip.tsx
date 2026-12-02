import { describeGap, formatDate, formatValue } from '../domain/format';
import type { Model } from '../domain/model';
import { meets } from '../domain/spec';
import type { Evaluation } from '../domain/types';
import type { Hover } from './linking';
import styles from './Tooltip.module.css';

const OFFSET = 14;
/** Rough tooltip footprint, used only to decide which side of the pointer has room. */
const FOOTPRINT = { width: 250, height: 150 };

interface TooltipProps {
  model: Model;
  hover: Hover | null;
  evaluations: readonly Evaluation[];
  hasLimits: boolean;
  picked: boolean;
}

export function Tooltip({ model, hover, evaluations, hasLimits, picked }: TooltipProps) {
  if (!hover?.anchor) return null;
  const experiment = model.dataset.experiments[hover.row];
  const evaluation = evaluations[hover.row];
  if (!experiment || !evaluation) return null;

  const { x, y } = hover.anchor;
  const flipX = x + FOOTPRINT.width > window.innerWidth;
  const flipY = y + FOOTPRINT.height > window.innerHeight;

  return (
    <div
      className={styles.tooltip}
      style={{ left: x + (flipX ? -OFFSET : OFFSET), top: y + (flipY ? -OFFSET : OFFSET) }}
      data-flip-x={flipX || undefined}
      data-flip-y={flipY || undefined}
      aria-hidden="true"
    >
      <p className={styles.title}>
        {experiment.label}
        <span>{formatDate(experiment)}</span>
      </p>

      <dl className={styles.values}>
        {[...new Set(hover.detail)].map((id) => {
          const property = model.properties.get(id);
          if (!property) return null;
          const value = property.values[hover.row]!;
          const unused = model.optional.has(id) && value === 0;
          return (
            <div key={id}>
              <dd>{unused ? 'Not used' : formatValue(property, value)}</dd>
              <dt>{property.name}</dt>
            </div>
          );
        })}
      </dl>

      {hasLimits && (
        <p className={styles.status} data-meets={meets(evaluation) || undefined}>
          {meets(evaluation)
            ? 'Meets every target'
            : evaluation.misses
                .map((miss) => {
                  const property = model.properties.get(miss.propertyId)!;
                  return `${property.name} ${describeGap(property, miss.side, miss.gap)}`;
                })
                .join(', ')}
        </p>
      )}
      {hover.hidden ? (
        <p className={styles.hint}>
          {hover.hidden} more {hover.hidden === 1 ? 'experiment sits' : 'experiments sit'} exactly
          here. Pick those from the table.
        </p>
      ) : null}
      <p className={styles.hint}>{picked ? 'Click to stop comparing' : 'Click to compare'}</p>
    </div>
  );
}
