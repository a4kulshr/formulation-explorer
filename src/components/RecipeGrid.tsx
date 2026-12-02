import { memo, useMemo, type MouseEvent } from 'react';
import type { Family } from '../domain/families';
import { formatDate, formatNumber, formatValue, tagLetter } from '../domain/format';
import type { Model } from '../domain/model';
import { byCloseness } from '../domain/spec';
import { MAX_SELECTED, type Picked } from '../domain/state';
import type { Evaluation, Mark, Property } from '../domain/types';
import type { Linking } from './linking';
import styles from './RecipeGrid.module.css';
import { TagBadge } from './TagBadge';

const SLOTS = Array.from({ length: MAX_SELECTED }, (_, slot) => slot);
/** Shortest bar for a setting that is never zero, so its lowest value still shows. */
const FLOOR = 0.2;

function barHeight(value: number, [min, max]: readonly [number, number]) {
  if (max <= min) return 1;
  const share = (value - min) / (max - min);
  return min === 0 ? share : FLOOR + (1 - FLOOR) * share;
}

interface RowProps {
  property: Property;
  domain: readonly [number, number];
  /** True when a zero amount means the ingredient was left out. */
  optional: boolean;
  /** Dataset rows in display order, with `null` marking the gap between the two groups. */
  columns: readonly (number | null)[];
  marks: readonly Mark[];
  matchCount: number;
  comparing: boolean;
  slotRows: readonly (number | undefined)[];
}

const IngredientRow = memo(function IngredientRow({
  property,
  domain,
  optional,
  columns,
  marks,
  matchCount,
  comparing,
  slotRows,
}: RowProps) {
  const inUse = (row: number) => !optional || property.values[row]! > 0;

  const usedBy = property.values.filter(
    (_, row) => inUse(row) && (!comparing || marks[row] === 'match'),
  ).length;
  const emphasis =
    !comparing || !optional
      ? undefined
      : usedBy === matchCount
        ? 'all'
        : usedBy === 0
          ? 'none'
          : undefined;

  return (
    <tr data-emphasis={emphasis}>
      <th scope="row" className={styles.name}>
        {property.name}
      </th>
      {columns.map((row) =>
        row === null ? (
          <td key="gap" className={styles.gap} aria-hidden="true" />
        ) : (
          <td
            key={row}
            className={styles.cell}
            data-row={row}
            data-property={property.id}
            data-mark={marks[row]}
          >
            {inUse(row) && (
              <span
                className={styles.bar}
                style={{ height: `${barHeight(property.values[row]!, domain) * 100}%` }}
              />
            )}
            <span className="visually-hidden">
              {inUse(row) ? formatValue(property, property.values[row]!) : 'not used'}
            </span>
          </td>
        ),
      )}
      <td className={styles.usedBy}>{optional ? usedBy : ''}</td>
      {slotRows.map((row, slot) => (
        <td
          key={slot}
          className={styles.amount}
          data-unused={(row !== undefined && !inUse(row)) || undefined}
        >
          {row === undefined ? '' : inUse(row) ? formatValue(property, property.values[row]!) : '–'}
        </td>
      ))}
    </tr>
  );
});

function scaleNote(family: Family, [min, max]: readonly [number, number]): string {
  const decimals = Math.max(...family.properties.map((property) => property.decimals));
  return min === 0
    ? `full bar = ${formatNumber(max, decimals)}`
    : `bars run from ${formatNumber(min, decimals)} to ${formatNumber(max, decimals)}`;
}

interface RecipeGridProps {
  model: Model;
  evaluations: readonly Evaluation[];
  linking: Linking;
  selected: readonly Picked[];
  matchCount: number;
  hasLimits: boolean;
}

export const RecipeGrid = memo(function RecipeGrid({
  model,
  evaluations,
  linking,
  selected,
  matchCount,
  hasLimits,
}: RecipeGridProps) {
  const { experiments } = model.dataset;
  const { marks, tags, hoveredRow, onHover, onToggle } = linking;
  const total = experiments.length;
  const comparing = hasLimits && matchCount > 0;

  // Matching experiments first, then the rest by how close they came, with a gap between the two.
  const columns = useMemo(() => {
    const order: (number | null)[] = byCloseness(evaluations);
    if (hasLimits && matchCount > 0 && matchCount < order.length) order.splice(matchCount, 0, null);
    return order;
  }, [evaluations, hasLimits, matchCount]);

  const slotRows = useMemo(
    () =>
      SLOTS.map((slot) => {
        const pick = selected.find((candidate) => candidate.slot === slot);
        return pick && model.rowById.get(pick.id);
      }),
    [selected, model],
  );

  // One listener for the whole grid: the cell under the pointer says which experiment it is.
  const handlePointerMove = (event: MouseEvent<HTMLTableSectionElement>) => {
    const cell = (event.target as Element).closest<HTMLElement>('[data-row]');
    if (!cell) return onHover(null);
    onHover({
      row: Number(cell.dataset.row),
      anchor: { x: event.clientX, y: event.clientY },
      detail: cell.dataset.property ? [cell.dataset.property] : [],
    });
  };

  const handleClick = (event: MouseEvent<HTMLTableSectionElement>) => {
    const cell = (event.target as Element).closest<HTMLElement>('td[data-row]');
    if (cell) onToggle(Number(cell.dataset.row));
  };

  return (
    <section className={styles.panel} aria-labelledby="recipe-heading">
      <h2 id="recipe-heading">What went into each experiment</h2>
      <p className={styles.help}>
        One column per experiment{hasLimits && ', closest to your targets first'}. A taller bar
        means more of that ingredient, and an empty cell means it was not used. Click a column to
        read its amounts on the right.
      </p>

      <div className={styles.scroll}>
        <table className={styles.table}>
          <colgroup>
            <col className={styles.nameColumn} />
            {columns.map((row) =>
              row === null ? (
                <col key="gap" className={styles.gapColumn} />
              ) : (
                <col
                  key={row}
                  className={styles.cellColumn}
                  data-hovered={row === hoveredRow || undefined}
                  data-picked={tags.has(row) || undefined}
                />
              ),
            )}
            <col className={styles.usedByColumn} />
            {SLOTS.map((slot) => (
              <col key={slot} className={styles.amountColumn} />
            ))}
          </colgroup>

          <thead onPointerMove={handlePointerMove} onPointerLeave={() => onHover(null)}>
            <tr>
              <th scope="col">
                <span className="visually-hidden">Ingredient or setting</span>
              </th>
              {columns.map((row) => {
                if (row === null) return <td key="gap" aria-hidden="true" />;
                const experiment = experiments[row]!;
                const slot = tags.get(row);
                return (
                  <th key={row} scope="col" className={styles.experiment} data-row={row}>
                    <button
                      type="button"
                      className={styles.pick}
                      data-mark={marks[row]}
                      aria-pressed={slot !== undefined}
                      aria-label={`Compare ${experiment.label}, ${formatDate(experiment)}`}
                      onClick={() => onToggle(row)}
                    >
                      {slot === undefined ? null : <TagBadge slot={slot} />}
                    </button>
                  </th>
                );
              })}
              <th scope="col" className={styles.usedBy}>
                Used by
                <span className={styles.of}>
                  {comparing ? `of ${matchCount} matching` : `of all ${total}`}
                </span>
              </th>
              {SLOTS.map((slot) => {
                const row = slotRows[slot];
                const experiment = row === undefined ? undefined : experiments[row];
                return (
                  <th key={slot} scope="col" className={styles.amount}>
                    {experiment ? (
                      <button
                        type="button"
                        className={styles.remove}
                        onClick={() => onToggle(row!)}
                      >
                        <TagBadge slot={slot} />
                        <span className="visually-hidden">
                          Remove {tagLetter(slot)}, {experiment.label} {formatDate(experiment)}
                        </span>
                      </button>
                    ) : (
                      <TagBadge slot={slot} empty />
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>

          {model.families.map((family) => {
            const shared = family.sharedScale
              ? model.amountDomains.get(family.properties[0]!.id)
              : undefined;
            return (
              <tbody
                key={family.label}
                onPointerMove={handlePointerMove}
                onPointerLeave={() => onHover(null)}
                onClick={handleClick}
              >
                <tr className={styles.family}>
                  <th scope="rowgroup">{family.label}</th>
                  <td colSpan={columns.length + 1 + MAX_SELECTED}>
                    {shared && scaleNote(family, shared)}
                  </td>
                </tr>
                {family.properties.map((property) => (
                  <IngredientRow
                    key={property.id}
                    property={property}
                    domain={model.amountDomains.get(property.id)!}
                    optional={model.optional.has(property.id)}
                    columns={columns}
                    marks={marks}
                    matchCount={matchCount}
                    comparing={comparing}
                    slotRows={slotRows}
                  />
                ))}
              </tbody>
            );
          })}
        </table>
      </div>
    </section>
  );
});
