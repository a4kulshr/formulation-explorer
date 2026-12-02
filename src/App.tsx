import { useCallback, useMemo, useState } from 'react';
import styles from './App.module.css';
import { ExperimentTable } from './components/ExperimentTable';
import type { Hover, Linking } from './components/linking';
import { RecipeGrid } from './components/RecipeGrid';
import { RequirementsPanel } from './components/RequirementsPanel';
import { ScatterPlot } from './components/ScatterPlot';
import { Summary } from './components/Summary';
import { Tooltip } from './components/Tooltip';
import type { Model } from './domain/model';
import type { Limit } from './domain/types';
import { useExplorer } from './hooks/useExplorer';

export function App({ model }: { model: Model }) {
  const { state, dispatch, evaluations, marks, tags, matchCount, activeCount, relaxations } =
    useExplorer(model);
  const [hover, setHover] = useState<Hover | null>(null);
  const [chartEnlarged, setChartEnlarged] = useState(false);
  const { experiments } = model.dataset;

  const handleToggle = useCallback(
    (row: number) => {
      const experiment = experiments[row];
      if (experiment) dispatch({ type: 'toggleSelected', id: experiment.id });
    },
    [dispatch, experiments],
  );

  // Only the hovered row is shared: the pointer position changes on every move and would
  // otherwise re-render every view with it.
  const hoveredRow = hover?.row ?? null;
  const linking = useMemo<Linking>(
    () => ({ marks, tags, hoveredRow, onHover: setHover, onToggle: handleToggle }),
    [marks, tags, hoveredRow, handleToggle],
  );

  const handleLimit = useCallback(
    (propertyId: string, limit: Limit) => dispatch({ type: 'setLimit', propertyId, limit }),
    [dispatch],
  );
  const handleReset = useCallback(() => dispatch({ type: 'resetSpec' }), [dispatch]);
  const handleAxisChange = useCallback(
    (axis: 'x' | 'y', propertyId: string) => dispatch({ type: 'setAxis', axis, propertyId }),
    [dispatch],
  );
  const handleSwapAxes = useCallback(() => dispatch({ type: 'swapAxes' }), [dispatch]);
  const handleToggleEnlarged = useCallback(() => setChartEnlarged((enlarged) => !enlarged), []);

  return (
    <div className={styles.app}>
      <aside className={styles.rail}>
        <h1 className={styles.title}>Formulation explorer</h1>
        <p className={styles.intro}>
          {experiments.length} rubber compound experiments. Set property targets, then see which
          experiments met them and what went into them.
        </p>
        <RequirementsPanel
          model={model}
          spec={state.spec}
          evaluations={evaluations}
          linking={linking}
          onChange={handleLimit}
          onReset={handleReset}
        />
      </aside>

      <main className={styles.main}>
        <Summary
          model={model}
          matchCount={matchCount}
          activeCount={activeCount}
          relaxations={relaxations}
          spec={state.spec}
          onApply={handleLimit}
        />
        <ScatterPlot
          model={model}
          xId={state.xId}
          yId={state.yId}
          spec={state.spec}
          linking={linking}
          enlarged={chartEnlarged}
          onAxisChange={handleAxisChange}
          onSwapAxes={handleSwapAxes}
          onToggleEnlarged={handleToggleEnlarged}
        />
        <RecipeGrid
          model={model}
          evaluations={evaluations}
          linking={linking}
          selected={state.selected}
          matchCount={matchCount}
          hasLimits={activeCount > 0}
        />
        <ExperimentTable
          model={model}
          evaluations={evaluations}
          linking={linking}
          activeCount={activeCount}
        />
      </main>

      <Tooltip
        model={model}
        hover={hover}
        evaluations={evaluations}
        hasLimits={activeCount > 0}
        picked={hoveredRow !== null && tags.has(hoveredRow)}
      />
    </div>
  );
}
