import { useEffect, useMemo, useReducer } from 'react';
import type { Model } from '../domain/model';
import { suggestRelaxations } from '../domain/relax';
import { countActive, evaluate, meets } from '../domain/spec';
import { createReducer } from '../domain/state';
import type { Mark } from '../domain/types';
import { decodeState, encodeState } from '../domain/urlState';

const URL_WRITE_DELAY_MS = 200;

export function useExplorer(model: Model) {
  const reducer = useMemo(() => createReducer(model), [model]);
  const [state, dispatch] = useReducer(reducer, model, (m) =>
    decodeState(window.location.search, m),
  );

  useEffect(() => {
    // Debounced: Safari throws once replaceState is called ~100 times in 30s, which a slider drag does.
    const timer = window.setTimeout(() => {
      const query = encodeState(state, model);
      const url = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`;
      window.history.replaceState(null, '', url);
    }, URL_WRITE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [state, model]);

  const { outputs, experiments } = model.dataset;

  const evaluations = useMemo(
    () => evaluate(outputs, state.spec, experiments.length),
    [outputs, state.spec, experiments.length],
  );

  const derived = useMemo(() => {
    const marks: Mark[] = evaluations.map((evaluation) => (meets(evaluation) ? 'match' : 'out'));
    const matchCount = marks.filter((mark) => mark === 'match').length;
    return {
      marks,
      matchCount,
      relaxations: matchCount === 0 ? suggestRelaxations(outputs, evaluations) : [],
    };
  }, [evaluations, outputs]);

  const tags = useMemo(
    () => new Map(state.selected.map((pick) => [model.rowById.get(pick.id)!, pick.slot] as const)),
    [state.selected, model],
  );

  return {
    state,
    dispatch,
    evaluations,
    tags,
    activeCount: countActive(state.spec),
    ...derived,
  };
}

export type Explorer = ReturnType<typeof useExplorer>;
