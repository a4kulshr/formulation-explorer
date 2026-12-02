import { memo, useMemo, useState } from 'react';
import { describeGap, formatDate, formatValue } from '../domain/format';
import type { Model } from '../domain/model';
import { meets } from '../domain/spec';
import type { Evaluation } from '../domain/types';
import styles from './ExperimentTable.module.css';
import type { Linking } from './linking';
import { TagBadge } from './TagBadge';

const BY_CLOSENESS = 'closeness';
const BY_DATE = 'date';

interface Sort {
  key: string;
  descending: boolean;
}

interface ExperimentTableProps {
  model: Model;
  evaluations: readonly Evaluation[];
  linking: Linking;
  activeCount: number;
}

export const ExperimentTable = memo(function ExperimentTable({
  model,
  evaluations,
  linking,
  activeCount,
}: ExperimentTableProps) {
  const { experiments, outputs } = model.dataset;
  const [sort, setSort] = useState<Sort>({ key: BY_CLOSENESS, descending: false });

  const order = useMemo(() => {
    const column = model.properties.get(sort.key)?.values;
    const rank = (row: number) => {
      if (column) return column[row]!;
      if (sort.key === BY_CLOSENESS) return evaluations[row]!.distance;
      // Undated experiments keep their place at the end.
      const date = experiments[row]!.date;
      return date ? Date.parse(date) : Number.MAX_SAFE_INTEGER;
    };
    const direction = sort.descending ? -1 : 1;
    // Dataset order breaks ties, so equal rows never shuffle between renders.
    return experiments
      .map((_, row) => row)
      .sort((a, b) => direction * (rank(a) - rank(b)) || a - b);
  }, [experiments, evaluations, model, sort]);

  // A column only needs room for "0.4 under" while some experiment is actually missing its limit.
  const missed = useMemo(
    () => new Set(evaluations.flatMap((evaluation) => evaluation.misses.map((m) => m.propertyId))),
    [evaluations],
  );

  const header = (key: string, label: string, numeric = false) => {
    const sorted = sort.key === key;
    const arrow = (
      <span className={styles.arrow} aria-hidden="true">
        {sorted ? (sort.descending ? '↓' : '↑') : ''}
      </span>
    );
    return (
      <th
        key={key}
        scope="col"
        className={numeric ? styles.numeric : undefined}
        aria-sort={sorted ? (sort.descending ? 'descending' : 'ascending') : undefined}
      >
        <button
          type="button"
          className={styles.sort}
          onClick={() => setSort({ key, descending: sorted && !sort.descending })}
        >
          {numeric && arrow}
          {label}
          {!numeric && arrow}
        </button>
        {missed.has(key) && <span className={styles.gap} />}
      </th>
    );
  };

  return (
    <section className={styles.panel} aria-labelledby="table-heading">
      <h2 id="table-heading">All {experiments.length} experiments</h2>
      <div className={styles.scroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col" className={styles.check}>
                <span className="visually-hidden">Compare</span>
              </th>
              {header(BY_DATE, 'Experiment')}
              {header(BY_CLOSENESS, 'Against targets')}
              {outputs.map((property) => header(property.id, property.name, true))}
            </tr>
          </thead>
          <tbody>
            {order.map((row) => {
              const experiment = experiments[row]!;
              const evaluation = evaluations[row]!;
              const slot = linking.tags.get(row);
              const passes = meets(evaluation);

              return (
                <tr
                  key={experiment.id}
                  data-out={!passes || undefined}
                  data-hovered={linking.hoveredRow === row || undefined}
                  onPointerEnter={() => linking.onHover({ row })}
                  onPointerLeave={() => linking.onHover(null)}
                  onClick={() => linking.onToggle(row)}
                >
                  <td className={styles.check}>
                    <input
                      type="checkbox"
                      checked={slot !== undefined}
                      aria-label={`Compare ${experiment.label}, ${formatDate(experiment)}`}
                      onChange={() => linking.onToggle(row)}
                      onClick={(event) => event.stopPropagation()}
                    />
                  </td>
                  <th scope="row">
                    <span className={styles.experiment}>
                      {slot !== undefined && <TagBadge slot={slot} />}
                      {experiment.label}
                      <span className={styles.date}>{formatDate(experiment)}</span>
                    </span>
                  </th>
                  <td className={styles.status}>
                    {activeCount === 0 ? (
                      <span className={styles.idle}>–</span>
                    ) : passes ? (
                      <>
                        <span className={styles.dot} aria-hidden="true" />
                        Meets{' '}
                        {activeCount === 1
                          ? 'the target'
                          : activeCount === 2
                            ? 'both'
                            : `all ${activeCount}`}
                      </>
                    ) : (
                      `Misses ${evaluation.misses.length} of ${activeCount}`
                    )}
                  </td>
                  {outputs.map((property) => {
                    const miss = evaluation.misses.find((m) => m.propertyId === property.id);
                    return (
                      <td key={property.id} className={styles.numeric}>
                        {formatValue(property, property.values[row]!)}
                        {missed.has(property.id) && (
                          <span className={styles.gap}>
                            {miss ? describeGap(property, miss.side, miss.gap) : ''}
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
});
