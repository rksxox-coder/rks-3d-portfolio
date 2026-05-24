import { useEffect } from 'react';
import { useProgress } from '@react-three/drei';

import { useStore } from '@state/useStore';

/**
 * Bridges drei's `useProgress` into the global loading slice. Mount it
 * once inside the Canvas. It renders nothing.
 *
 * Why a component (not a hook) - it must live under the Canvas so
 * `useProgress` is reading from the same loading manager that the
 * scene's GLTF/texture loaders use.
 *
 * Mount-time safety net
 * ---------------------
 * The Canvas is lazy-loaded behind a React `<Suspense>`, so this
 * component only mounts once the WebGL stack is actually up. That
 * makes it the right place to drop a "we're alive" timeout: if no
 * loaders register within ~600ms (the scene has nothing to stream),
 * we mark loaded explicitly so the Preloader never hangs.
 */
export function LoadingBridge() {
  const { progress, item, loaded, total } = useProgress();
  const setProgress = useStore((s) => s.setProgress);
  const setMessage = useStore((s) => s.setMessage);
  const markLoaded = useStore((s) => s.markLoaded);

  useEffect(() => {
    setProgress(progress);
    if (total > 0 && loaded === total && progress >= 100) {
      markLoaded();
    }
  }, [progress, loaded, total, setProgress, markLoaded]);

  useEffect(() => {
    if (item) setMessage(`Loading ${shortName(item)}...`);
  }, [item, setMessage]);

  // Mount-time safety net. Fires only if the experience has no real
  // streaming assets (or they've all completed synchronously) - in
  // both cases the user has been staring at the Preloader for long
  // enough to see it, and the WebGL surface is ready behind it.
  useEffect(() => {
    const id = window.setTimeout(() => {
      const state = useStore.getState();
      if (!state.isLoaded) state.markLoaded();
    }, 600);
    return () => window.clearTimeout(id);
  }, []);

  return null;
}

/**
 * Trim a URL down to a human-friendly asset name.
 * @param {string} url
 */
function shortName(url) {
  try {
    const u = new URL(url, window.location.origin);
    return decodeURIComponent(u.pathname.split('/').pop() || url);
  } catch {
    return url;
  }
}
