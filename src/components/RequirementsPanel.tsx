import { memo } from 'react';
import type { Model } from '../domain/model';
import { countActive } from '../domain/spec';
import type { Evaluation, Limit, Spec } from '../domain/types';
import type { Linking } from './linking';
import { RequirementRow } from './RequirementRow';
import styles from './RequirementsPanel.module.css';

interface RequirementsPanelProps {
  model: Model;
  spec: Spec;
  evaluations: readonly Evaluation[];
  linking: Linking;
  onChange: (propertyId: string, limit: Limit) => void;
  onReset: () => void;
}

export const RequirementsPanel = memo(function RequirementsPanel({
  model,
  spec,
  evaluations,
  linking,
  onChange,
  onReset,
}: RequirementsPanelProps) {
  return (
    <section aria-labelledby="targets-heading">
      <header className={styles.header}>
        <h2 id="targets-heading">Property targets</h2>
        <button
          className={styles.reset}
          type="button"
          disabled={countActive(spec) === 0}
          onClick={onReset}
        >
          Clear all
        </button>
      </header>
      <p className={styles.help}>
        Drag a handle or type a value. A hollow dot is an experiment that only that target is
        keeping out.
      </p>

      {model.dataset.outputs.map((property) => (
        <RequirementRow
          key={property.id}
          property={property}
          scale={model.scales.get(property.id)!}
          limit={spec[property.id]}
          evaluations={evaluations}
          linking={linking}
          onChange={onChange}
        />
      ))}
    </section>
  );
});
