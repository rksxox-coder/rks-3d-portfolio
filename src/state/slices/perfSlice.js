import { PERF_TIERS, PERF_TIER_ORDER } from '@utils/constants';

/**
 * @file Perf slice. Holds the resolved performance tier and its
 * derived budget. The tier is set at mount time based on viewport +
 * DPR (the cheap, stable signal) and can be demoted at runtime by
 * drei's <PerformanceMonitor> when the GPU can't sustain 60fps.
 *
 * Promotion vs demotion
 * ---------------------
 * We deliberately bias toward demotion. Promoting at runtime would
 * mean rebuilding shadow render targets / re-allocating particle
 * arrays mid-experience, which produces a worse UX than just running
 * a tier below the maximum. The runtime monitor only ever steps the
 * tier *down*; the next page load gets a fresh assessment.
 */

/**
 * @typedef {keyof typeof PERF_TIERS} PerfTier
 */

/**
 * @typedef {Object} PerfBudget
 * @property {number}  shadowMapSize      Per-side resolution of the directional shadow map.
 * @property {boolean} contactShadows     Whether to render drei <ContactShadows>.
 * @property {boolean} environmentMap     Whether to load an HDRI environment.
 * @property {number}  particleCount      Particle count for ProjectParticles.
 * @property {number}  maxDpr             Upper bound for adaptive DPR.
 */

/**
 * @typedef {Object} PerfState
 * @property {PerfTier}   perfTier        Current tier ('high' | 'medium' | 'low').
 * @property {boolean}    isMobile        True if viewport width < MOBILE_BREAKPOINT_PX.
 * @property {boolean}    perfTierLocked  True after the runtime monitor has demoted at least once;
 *                                        prevents a subsequent incline from promoting back.
 * @property {PerfBudget} perfBudget      Computed budget for the active tier.
 */

/**
 * @typedef {Object} PerfActions
 * @property {(tier: PerfTier, opts?: { fromMonitor?: boolean }) => void} setPerfTier
 *   Set the tier. When called with `fromMonitor: true`, only demotion
 *   is allowed and the tier is locked to prevent re-promotion.
 * @property {(isMobile: boolean) => void} setIsMobile
 * @property {() => void}                  resetPerf
 */

/** @typedef {PerfState & PerfActions} PerfSlice */

/** @param {PerfTier} tier @returns {PerfBudget} */
const budgetFor = (tier) => PERF_TIERS[tier];

/** @type {PerfState} */
const initial = {
  perfTier: 'high',
  isMobile: false,
  perfTierLocked: false,
  perfBudget: budgetFor('high'),
};

/**
 * @type {import('zustand').StateCreator<
 *   PerfSlice,
 *   [['zustand/devtools', never], ['zustand/subscribeWithSelector', never]],
 *   [],
 *   PerfSlice
 * >}
 */
export const createPerfSlice = (set, get) => ({
  ...initial,

  setPerfTier: (tier, opts) => {
    if (!(tier in PERF_TIERS)) {
      if (import.meta.env.DEV) {
        console.warn(`[perfSlice] Unknown tier: "${tier}"`);
      }
      return;
    }
    const { perfTier } = get();
    if (perfTier === tier) return;

    // Runtime monitor: only ever demote, and lock the tier afterward
    // so a manual call can't accidentally promote back. Crucially we
    // do NOT short-circuit on `perfTierLocked` here - that would block
    // chained demotions like high -> medium -> low.
    if (opts?.fromMonitor) {
      const currentRank = PERF_TIER_ORDER.indexOf(perfTier);
      const nextRank = PERF_TIER_ORDER.indexOf(tier);
      if (nextRank >= currentRank) return; // would be a promotion
      set(
        {
          perfTier: tier,
          perfBudget: budgetFor(tier),
          perfTierLocked: true,
        },
        false,
        'perf/demoteFromMonitor',
      );
      return;
    }

    // Manual / mount-time path: anything goes UNLESS the runtime
    // monitor has already locked the tier, in which case we only
    // accept further demotions.
    const { perfTierLocked } = get();
    if (perfTierLocked) {
      const currentRank = PERF_TIER_ORDER.indexOf(perfTier);
      const nextRank = PERF_TIER_ORDER.indexOf(tier);
      if (nextRank >= currentRank) return;
    }
    set(
      { perfTier: tier, perfBudget: budgetFor(tier) },
      false,
      'perf/setTier',
    );
  },

  setIsMobile: (isMobile) =>
    set({ isMobile: !!isMobile }, false, 'perf/setIsMobile'),

  resetPerf: () =>
    set(
      { ...initial, perfBudget: budgetFor(initial.perfTier) },
      false,
      'perf/reset',
    ),
});

/* ------------------------------------------------------------------ */
/* Selectors                                                           */
/* ------------------------------------------------------------------ */

/** @param {PerfSlice} s */
export const selectPerfTier = (s) => s.perfTier;
/** @param {PerfSlice} s */
export const selectPerfBudget = (s) => s.perfBudget;
/** @param {PerfSlice} s */
export const selectIsMobile = (s) => s.isMobile;
