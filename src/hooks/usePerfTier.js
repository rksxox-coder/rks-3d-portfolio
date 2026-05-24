import { useStore, useStoreShallow } from '@state/useStore';

/**
 * Convenience hook for components that need the active rendering
 * budget. Uses the shallow-equality selector so the consumer only
 * re-renders when a budget *field* actually changes (not on every
 * unrelated store mutation).
 *
 * @example
 *   const { shadowMapSize, contactShadows } = usePerfBudget();
 *
 * @returns {import('@state/slices/perfSlice').PerfBudget}
 */
export function usePerfBudget() {
  return useStoreShallow((s) => s.perfBudget);
}

/**
 * Read just the tier name. Cheaper than usePerfBudget when you only
 * branch on the label and don't need the numbers.
 *
 * @returns {import('@state/slices/perfSlice').PerfTier}
 */
export function usePerfTier() {
  return useStore((s) => s.perfTier);
}

/**
 * Read the (mount-time) mobile flag. Stable for the lifetime of the
 * page; safe to use in render branches.
 */
export function useIsMobile() {
  return useStore((s) => s.isMobile);
}
