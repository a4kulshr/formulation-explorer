import type { Model } from './model';
import { normalizeLimit, withLimit } from './spec';
import type { Limit, Spec } from './types';

export const MAX_SELECTED = 3;

export interface Picked {
  id: string;
  /** Index of the letter tag. Stays put while the experiment is selected. */
  slot: number;
}

export interface ExplorerState {
  spec: Spec;
  xId: string;
  yId: string;
  /** Oldest first. */
  selected: readonly Picked[];
}

export type Action =
  | { type: 'setLimit'; propertyId: string; limit: Limit }
  | { type: 'resetSpec' }
  | { type: 'setAxis'; axis: 'x' | 'y'; propertyId: string }
  | { type: 'swapAxes' }
  | { type: 'toggleSelected'; id: string };

export function initialState(model: Model): ExplorerState {
  const { outputs, inputs } = model.dataset;
  const candidates = [...outputs, ...inputs];
  const x = candidates[0]?.id ?? '';
  return { spec: {}, xId: x, yId: candidates[1]?.id ?? x, selected: [] };
}

function toggle(selected: readonly Picked[], id: string): readonly Picked[] {
  if (selected.some((pick) => pick.id === id)) {
    return selected.filter((pick) => pick.id !== id);
  }
  if (selected.length < MAX_SELECTED) {
    const taken = new Set(selected.map((pick) => pick.slot));
    const slot = Array.from({ length: MAX_SELECTED }, (_, i) => i).find((i) => !taken.has(i))!;
    return [...selected, { id, slot }];
  }
  // Full: the newcomer takes over the oldest pick's tag, so the other tags do not move.
  const [oldest, ...rest] = selected;
  return [...rest, { id, slot: oldest!.slot }];
}

export function createReducer(model: Model) {
  return function reducer(state: ExplorerState, action: Action): ExplorerState {
    switch (action.type) {
      case 'setLimit': {
        const scale = model.scales.get(action.propertyId);
        if (!scale) return state;
        const limit = normalizeLimit(action.limit, scale);
        return { ...state, spec: withLimit(state.spec, action.propertyId, limit) };
      }
      case 'resetSpec':
        return { ...state, spec: {} };
      case 'setAxis':
        if (!model.properties.has(action.propertyId)) return state;
        return action.axis === 'x'
          ? { ...state, xId: action.propertyId }
          : { ...state, yId: action.propertyId };
      case 'swapAxes':
        return { ...state, xId: state.yId, yId: state.xId };
      case 'toggleSelected':
        if (!model.rowById.has(action.id)) return state;
        return { ...state, selected: toggle(state.selected, action.id) };
    }
  };
}
