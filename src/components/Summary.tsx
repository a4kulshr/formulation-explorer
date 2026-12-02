import { memo } from 'react';
import { formatValue } from '../domain/format';
import type { Model } from '../domain/model';
import type { Limit, Relaxation, Spec } from '../domain/types';
import styles from './Summary.module.css';

const MAX_SUGGESTIONS = 3;

interface SummaryProps {
  model: Model;
  matchCount: number;
  activeCount: number;
  relaxations: readonly Relaxation[];
  spec: Spec;
  onApply: (propertyId: string, limit: Limit) => void;
}

function headline(matchCount: number, total: number, activeCount: number): string {
  if (activeCount === 0) return `${total} experiments, no targets set yet`;
  if (matchCount === 0) {
    return activeCount === 1
      ? 'No experiment meets this target'
      : `No experiment meets ${activeCount === 2 ? 'both' : `all ${activeCount}`} targets`;
  }
  const verb = matchCount === 1 ? 'meets' : 'meet';
  const targets =
    activeCount === 1
      ? 'your target'
      : activeCount === 2
        ? 'both of your targets'
        : `all ${activeCount} of your targets`;
  return `${matchCount} of ${total} experiments ${verb} ${targets}`;
}

export const Summary = memo(function Summary({
  model,
  matchCount,
  activeCount,
  relaxations,
  spec,
  onApply,
}: SummaryProps) {
  const total = model.dataset.experiments.length;
  const stuck = activeCount > 0 && matchCount === 0;

  return (
    <header>
      {/* Announced politely so slider changes are audible without stealing focus. */}
      <h2 className={styles.headline} aria-live="polite">
        {headline(matchCount, total, activeCount)}
      </h2>

      {activeCount === 0 && (
        <p className={styles.lede}>
          Set a target on the left and the experiments that meet it stay blue in every chart.
        </p>
      )}

      {stuck && relaxations.length === 0 && (
        <p className={styles.lede}>
          Changing one target will not be enough: every experiment misses at least two of them.
          Clear a target to widen the search.
        </p>
      )}

      {stuck && relaxations.length > 0 && (
        <div className={styles.fixes}>
          <p className={styles.lede}>The smallest single change that lets one through:</p>
          <ul>
            {relaxations.slice(0, MAX_SUGGESTIONS).map((relaxation) => {
              const property = model.properties.get(relaxation.propertyId)!;
              const lower = relaxation.side === 'min';
              return (
                <li key={`${relaxation.propertyId}${relaxation.side}`}>
                  <button
                    type="button"
                    className={styles.fix}
                    onClick={() =>
                      onApply(relaxation.propertyId, {
                        ...spec[relaxation.propertyId],
                        [relaxation.side]: relaxation.to,
                      })
                    }
                  >
                    {lower ? 'Lower' : 'Raise'} the {property.name} {lower ? 'minimum' : 'maximum'}{' '}
                    from {formatValue(property, relaxation.from)} to{' '}
                    {formatValue(property, relaxation.to)}
                  </button>
                  <span className={styles.gain}>
                    {relaxation.unlocks} {relaxation.unlocks === 1 ? 'experiment' : 'experiments'}{' '}
                    would qualify
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <ul className={styles.legend} aria-label="Legend">
        <li>
          <svg width="12" height="12" aria-hidden="true">
            <circle cx="6" cy="6" r="5" fill="var(--match)" />
          </svg>
          Meets every target
        </li>
        <li>
          <svg width="12" height="12" aria-hidden="true">
            <circle cx="6" cy="6" r="5" fill="var(--out)" />
          </svg>
          Misses at least one
        </li>
        <li>
          <svg width="16" height="16" aria-hidden="true">
            <circle cx="8" cy="8" r="7" fill="var(--tag)" />
            <text x="8" y="8" className={styles.legendTag}>
              A
            </text>
          </svg>
          Picked to compare
        </li>
      </ul>
    </header>
  );
});
