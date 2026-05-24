import { create } from 'zustand';
import { devtools, subscribeWithSelector } from 'zustand/middleware';
import { useShallow } from 'zustand/react/shallow';

import { createViewSlice } from './slices/viewSlice.js';
import { createLoadingSlice } from './slices/loadingSlice.js';
import { createGestureSlice } from './slices/gestureSlice.js';
import { createProjectSlice } from './slices/projectSlice.js';
import { createPerfSlice } from './slices/perfSlice.js';

/**
 * @file Root Zustand store. Composes the four feature slices into a
 * single global store and applies the middleware stack:
 *
 *   subscribeWithSelector  - lets R3F `useFrame` loops subscribe to
 *                            individual fields without re-rendering React.
 *   devtools               - Redux DevTools wiring; named actions are
 *                            emitted from each slice via the third arg
 *                            to `set(...)`.
 *
 * Public API:
 *   useStore(selector)       - subscribe like any Zustand hook.
 *   useStoreShallow(selector) - shallow-equality variant for selecting
 *                               object/array slices without churn.
 *   useStore.getState()      - imperative access (use sparingly, e.g.
 *                               inside event handlers / RAF loops).
 *   useStore.subscribe(...)  - imperative subscribe (great for bridging
 *                               external streams into React state).
 */

/**
 * @typedef {import('./slices/viewSlice.js').ViewSlice}        ViewSlice
 * @typedef {import('./slices/loadingSlice.js').LoadingSlice}  LoadingSlice
 * @typedef {import('./slices/gestureSlice.js').GestureSlice}  GestureSlice
 * @typedef {import('./slices/projectSlice.js').ProjectSlice}  ProjectSlice
 * @typedef {import('./slices/perfSlice.js').PerfSlice}        PerfSlice
 */

/**
 * The aggregate shape of the global store - the union of every slice.
 * @typedef {ViewSlice & LoadingSlice & GestureSlice & ProjectSlice & PerfSlice} AppState
 */

/**
 * Global store hook.
 *
 * @example
 *   const view = useStore((s) => s.currentView);
 *   const setView = useStore((s) => s.setView);
 *
 * @type {import('zustand').UseBoundStore<
 *   import('zustand').StoreApi<AppState> & {
 *     subscribe: import('zustand/middleware').StoreSubscribeWithSelector<AppState>['subscribe'];
 *   }
 * >}
 */
export const useStore = create()(
  devtools(
    subscribeWithSelector((set, get, store) => ({
      ...createViewSlice(set, get, store),
      ...createLoadingSlice(set, get, store),
      ...createGestureSlice(set, get, store),
      ...createProjectSlice(set, get, store),
      ...createPerfSlice(set, get, store),
    })),
    {
      name: 'rks-3d-portfolio',
      enabled: import.meta.env.DEV,
    },
  ),
);

/**
 * Convenience wrapper around `useStore` that applies shallow equality
 * automatically. Use it when selecting an object or tuple of values.
 *
 * @example
 *   const { x, y, active } = useStoreShallow((s) => s.gestureData);
 *
 * @template T
 * @param {(state: AppState) => T} selector
 * @returns {T}
 */
export const useStoreShallow = (selector) => useStore(useShallow(selector));

/* ------------------------------------------------------------------ */
/* Re-export selectors so consumers can `import { selectFoo } from`    */
/* '@state/useStore' without knowing the slice file structure.         */
/* ------------------------------------------------------------------ */

export {
  selectCurrentView,
  selectIsTransitioning,
} from './slices/viewSlice.js';

export {
  selectLoadingProgress,
  selectIsLoaded,
  selectLoadingMessage,
} from './slices/loadingSlice.js';

export {
  selectGestureData,
  selectIsGestureActive,
} from './slices/gestureSlice.js';

export {
  selectActiveProject,
  selectProjects,
} from './slices/projectSlice.js';

export {
  selectPerfTier,
  selectPerfBudget,
  selectIsMobile,
} from './slices/perfSlice.js';
