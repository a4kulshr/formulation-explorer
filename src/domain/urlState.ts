import { tagLetter } from './format';
import type { Model } from './model';
import { normalizeLimit, SIDES, withLimit } from './spec';
import { initialState, MAX_SELECTED, type ExplorerState, type Picked } from './state';
import type { Limit, Spec } from './types';

const limitKey = (side: string, name: string) => `${side}.${name}`;
const PICK_PREFIX = 'pick.';

export function encodeState(state: ExplorerState, model: Model): string {
  const defaults = initialState(model);
  const params = new URLSearchParams();

  for (const property of model.dataset.outputs) {
    const limit = state.spec[property.id];
    for (const side of SIDES) {
      const value = limit?.[side];
      if (value !== undefined) params.set(limitKey(side, property.name), String(value));
    }
  }
  if (state.xId !== defaults.xId) params.set('x', state.xId);
  if (state.yId !== defaults.yId) params.set('y', state.yId);
  // Written oldest first under the letter each holds, so a link restores both.
  for (const pick of state.selected) params.append(PICK_PREFIX + tagLetter(pick.slot), pick.id);

  return params.toString();
}

function readNumber(params: URLSearchParams, key: string): number | undefined {
  const text = params.get(key);
  if (text === null || text.trim() === '') return undefined;
  const value = Number(text);
  return Number.isFinite(value) ? value : undefined;
}

function readPicks(params: URLSearchParams, model: Model): Picked[] {
  const picks: Picked[] = [];
  for (const [key, id] of params) {
    if (!key.startsWith(PICK_PREFIX)) continue;
    const slot = key.charCodeAt(PICK_PREFIX.length) - tagLetter(0).charCodeAt(0);
    const valid =
      key.length === PICK_PREFIX.length + 1 &&
      slot >= 0 &&
      slot < MAX_SELECTED &&
      model.rowById.has(id);
    if (valid && !picks.some((pick) => pick.slot === slot || pick.id === id)) {
      picks.push({ id, slot });
    }
  }
  return picks;
}

/** Reads a shared link. Anything unknown or malformed falls back to the default, never throws. */
export function decodeState(search: string, model: Model): ExplorerState {
  const defaults = initialState(model);
  const params = new URLSearchParams(search);

  let spec: Spec = {};
  for (const property of model.dataset.outputs) {
    const limit: Limit = {
      min: readNumber(params, limitKey('min', property.name)),
      max: readNumber(params, limitKey('max', property.name)),
    };
    spec = withLimit(spec, property.id, normalizeLimit(limit, model.scales.get(property.id)!));
  }

  const axis = (key: string, fallback: string) => {
    const id = params.get(key);
    return id !== null && model.properties.has(id) ? id : fallback;
  };

  return {
    spec,
    xId: axis('x', defaults.xId),
    yId: axis('y', defaults.yId),
    selected: readPicks(params, model),
  };
}
