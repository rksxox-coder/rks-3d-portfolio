import { GESTURE_DEFAULT } from '@utils/constants';
import { clamp } from '@utils/math';

/**
 * @file Gesture slice. Acts as a generic input bus so the source
 * (mouse, touch, MediaPipe hand-tracker, OSC, etc.) is decoupled from
 * the consumers (R3F camera rig, HUD reticle).
 *
 * Gesture coordinates are normalized to [-1, 1] on both axes - the
 * same convention as `useThree().pointer` - so any source can plug in.
 */

/**
 * @typedef {Object} GestureData
 * @property {number}  x       Normalized horizontal position in [-1, 1].
 * @property {number}  y       Normalized vertical position in [-1, 1].
 * @property {boolean} active  Whether a gesture is currently being tracked.
 */

/**
 * @typedef {Object} GestureState
 * @property {GestureData} gestureData       Latest sample.
 * @property {number}      gestureUpdatedAt  performance.now() timestamp of the last update.
 * @property {string | null} gestureSource   Identifier of the active producer (e.g. 'pointer', 'hand').
 */

/**
 * @typedef {Object} GestureActions
 * @property {(partial: Partial<GestureData>) => void} setGesture     Merge a partial gesture sample.
 * @property {(source: string | null) => void}         setGestureSource Identify which producer is feeding the bus.
 * @property {() => void}                               clearGesture   Mark the gesture inactive without losing the last position.
 * @property {() => void}                               resetGesture   Reset the slice to defaults.
 */

/** @typedef {GestureState & GestureActions} GestureSlice */

/** @type {GestureState} */
const initial = {
  gestureData: { ...GESTURE_DEFAULT },
  gestureUpdatedAt: 0,
  gestureSource: null,
};

/**
 * @type {import('zustand').StateCreator<
 *   GestureSlice,
 *   [['zustand/devtools', never], ['zustand/subscribeWithSelector', never]],
 *   [],
 *   GestureSlice
 * >}
 */
export const createGestureSlice = (set, get) => ({
  ...initial,

  setGesture: (partial) => {
    if (!partial) return;
    const prev = get().gestureData;

    // Normalize and validate before merging.
    const next = {
      x: typeof partial.x === 'number' ? clamp(partial.x, -1, 1) : prev.x,
      y: typeof partial.y === 'number' ? clamp(partial.y, -1, 1) : prev.y,
      active:
        typeof partial.active === 'boolean' ? partial.active : prev.active,
    };

    // Bail if nothing actually changed - this keeps the store quiet
    // even when the producer streams at 60-120Hz.
    if (
      next.x === prev.x &&
      next.y === prev.y &&
      next.active === prev.active
    ) {
      return;
    }

    set(
      { gestureData: next, gestureUpdatedAt: performance.now() },
      false,
      'gesture/set',
    );
  },

  setGestureSource: (source) =>
    set({ gestureSource: source }, false, 'gesture/setSource'),

  clearGesture: () => {
    const prev = get().gestureData;
    if (!prev.active) return;
    set(
      {
        gestureData: { ...prev, active: false },
        gestureUpdatedAt: performance.now(),
      },
      false,
      'gesture/clear',
    );
  },

  resetGesture: () =>
    set(
      { ...initial, gestureData: { ...GESTURE_DEFAULT } },
      false,
      'gesture/reset',
    ),
});

/* ------------------------------------------------------------------ */
/* Selectors                                                           */
/* ------------------------------------------------------------------ */

/** @param {GestureSlice} s */
export const selectGestureData = (s) => s.gestureData;
/** @param {GestureSlice} s */
export const selectIsGestureActive = (s) => s.gestureData.active;
