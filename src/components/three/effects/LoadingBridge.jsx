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
