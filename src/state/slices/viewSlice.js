import { VIEWS } from '@utils/constants';

/**
 * @file View slice. Owns the camera focus state and the transitions
 * between named views. The 3D camera rig reads `currentView` and
 * smoothly interpolates between presets.
 */

/**
 * @typedef {import('@utils/constants').ViewName} ViewName
 */

/**
 * @typedef {Object} ViewState
 * @property {ViewName} currentView    Current camera focus target.
 * @property {ViewName} previousView   Last view, used by transition logic.
 * @property {boolean}  isTransitioning Whether a camera transition is mid-flight.
 */

/**
 * @typedef {Object} ViewActions
 * @property {(view: ViewName) => void} setView                Set the active camera view (validated).
 * @property {() => void}                toggleView            Convenience toggle between global and monitor.
 * @property {(flag: boolean) => void}  setTransitioning      Mark a transition as in-progress (called by the camera rig).
 * @property {() => void}                resetView             Reset the slice back to defaults.
 */

/** @typedef {ViewState & ViewActions} ViewSlice */

const VALID_VIEWS = new Set(Object.values(VIEWS));

/** @type {ViewState} */
const initial = {
  currentView: VIEWS.GLOBAL,
  previousView: VIEWS.GLOBAL,
  isTransitioning: false,
};

/**
 * Slice creator following the Zustand slice pattern.
 *
 * @type {import('zustand').StateCreator<
 *   ViewSlice,
 *   [['zustand/devtools', never], ['zustand/subscribeWithSelector', never]],
 *   [],
 *   ViewSlice
 * >}
 */
export const createViewSlice = (set, get) => ({
  ...initial,

  setView: (view) => {
    if (!VALID_VIEWS.has(view)) {
      if (import.meta.env.DEV) {
        console.warn(`[viewSlice] Ignoring unknown view: "${view}"`);
      }
      return;
    }
    const { currentView } = get();
    if (currentView === view) return; // no-op
    set(
      { previousView: currentView, currentView: view, isTransitioning: true },
      false,
      'view/setView',
    );
  },

  toggleView: () => {
    const next =
      get().currentView === VIEWS.GLOBAL ? VIEWS.MONITOR : VIEWS.GLOBAL;
    get().setView(next);
  },

  setTransitioning: (flag) =>
    set({ isTransitioning: !!flag }, false, 'view/setTransitioning'),

  resetView: () => set({ ...initial }, false, 'view/reset'),
});

/* ------------------------------------------------------------------ */
/* Selectors - colocated with the slice to keep subscriptions cheap.   */
/* ------------------------------------------------------------------ */

/** @param {ViewSlice} s */
export const selectCurrentView = (s) => s.currentView;
/** @param {ViewSlice} s */
export const selectIsTransitioning = (s) => s.isTransitioning;
