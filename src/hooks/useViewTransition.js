import { useCallback } from 'react';

import { useStore } from '@state/useStore';
import { VIEWS } from '@utils/constants';

/**
 * Small UX hook around the view slice. Returns a memoized API that the
 * HUD buttons can call without each component re-importing VIEWS.
 *
 * @returns {{
 *   currentView: import('@utils/constants').ViewName,
 *   isTransitioning: boolean,
 *   focusGlobal: () => void,
 *   focusMonitor: () => void,
 *   toggle: () => void,
 * }}
 */
export function useViewTransition() {
  const currentView = useStore((s) => s.currentView);
  const isTransitioning = useStore((s) => s.isTransitioning);
  const setView = useStore((s) => s.setView);
  const toggleView = useStore((s) => s.toggleView);

  const focusGlobal = useCallback(() => setView(VIEWS.GLOBAL), [setView]);
  const focusMonitor = useCallback(() => setView(VIEWS.MONITOR), [setView]);
  const toggle = useCallback(() => toggleView(), [toggleView]);

  return { currentView, isTransitioning, focusGlobal, focusMonitor, toggle };
}
