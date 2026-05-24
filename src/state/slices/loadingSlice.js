import { LOADING } from '@utils/constants';
import { clamp } from '@utils/math';

/**
 * @file Loading slice. Drives the custom preloader. Designed to be fed
 * either by the R3F `useProgress` hook or by manual `setProgress` calls
 * from non-three asset loaders (audio, models, fonts).
 */

/**
 * @typedef {Object} LoadingState
 * @property {number}  loadingProgress  Integer-clamped to [0, 100].
 * @property {boolean} isLoaded         True once progress crosses the reveal threshold.
 * @property {string | null} loadingMessage Optional status string ("Compiling shaders...").
 */

/**
 * @typedef {Object} LoadingActions
 * @property {(value: number) => void}        setProgress    Set the loading progress (clamped, idempotent).
 * @property {(message: string | null) => void} setMessage   Update the human-readable status string.
 * @property {() => void}                      markLoaded   Force-complete the loader (e.g. on timeout).
 * @property {() => void}                      resetLoading Reset the slice back to defaults.
 */

/** @typedef {LoadingState & LoadingActions} LoadingSlice */

/** @type {LoadingState} */
const initial = {
  loadingProgress: 0,
  isLoaded: false,
  loadingMessage: 'Booting...',
};

/**
 * @type {import('zustand').StateCreator<
 *   LoadingSlice,
 *   [['zustand/devtools', never], ['zustand/subscribeWithSelector', never]],
 *   [],
 *   LoadingSlice
 * >}
 */
export const createLoadingSlice = (set, get) => ({
  ...initial,

  setProgress: (value) => {
    const next = clamp(Math.round(value), LOADING.MIN, LOADING.MAX);
    const { loadingProgress, isLoaded } = get();
    if (next === loadingProgress) return; // skip duplicate frames
    set(
      {
        loadingProgress: next,
        isLoaded: isLoaded || next >= LOADING.REVEAL_THRESHOLD,
      },
      false,
      'loading/setProgress',
    );
  },

  setMessage: (message) =>
    set({ loadingMessage: message }, false, 'loading/setMessage'),

  markLoaded: () =>
    set(
      { loadingProgress: LOADING.MAX, isLoaded: true, loadingMessage: null },
      false,
      'loading/markLoaded',
    ),

  resetLoading: () => set({ ...initial }, false, 'loading/reset'),
});

/* ------------------------------------------------------------------ */
/* Selectors                                                           */
/* ------------------------------------------------------------------ */

/** @param {LoadingSlice} s */
export const selectLoadingProgress = (s) => s.loadingProgress;
/** @param {LoadingSlice} s */
export const selectIsLoaded = (s) => s.isLoaded;
/** @param {LoadingSlice} s */
export const selectLoadingMessage = (s) => s.loadingMessage;
