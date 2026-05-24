/**
 * @file Cross-cutting constants. Anything referenced by both the 3D
 * scene and the 2D HUD lives here so the two layers stay in sync.
 */

/** Named camera focus targets used by the view system. */
export const VIEWS = Object.freeze({
  GLOBAL: 'global',
  MONITOR: 'monitor',
});

/** @typedef {(typeof VIEWS)[keyof typeof VIEWS]} ViewName */

/** Loading milestones that gate the HUD reveal. */
export const LOADING = Object.freeze({
  MIN: 0,
  MAX: 100,
  /** Below this value, the preloader fully covers the canvas. */
  REVEAL_THRESHOLD: 99,
});

/** Default gesture payload used when no input is connected. */
export const GESTURE_DEFAULT = Object.freeze({ x: 0, y: 0, active: false });

/** Viewport breakpoint (px) below which we treat the device as mobile.
 *  Matches Tailwind's `md:` breakpoint so the 3D and 2D layers
 *  consistently agree on what "mobile" means. */
export const MOBILE_BREAKPOINT_PX = 768;

/**
 * Per-tier rendering budgets. Components read their constraints from
 * these so adding/tuning a new tier is a single-file change.
 *
 * Rationale per field:
 *   - shadowMapSize:  Doubles cost-quadratically. 2048 is a sweet
 *                     spot for desktop; 1024 is fine on retina laptops;
 *                     512 keeps the directional light usable on phones.
 *   - contactShadows: drei's render pass; soft, beautiful, but a
 *                     measurable hit on integrated GPUs.
 *   - environmentMap: drei <Environment /> IBL. Decoded lazily and
 *                     cached, so we keep it on for medium and only
 *                     drop it at the lowest tier.
 *   - particleCount:  CPU sim is O(n); shader fragment cost is O(n)
 *                     in screen coverage. Both scale linearly.
 *   - maxDpr:         Upper bound for the Canvas dpr prop. <AdaptiveDpr>
 *                     can drop below this dynamically.
 */
export const PERF_TIERS = Object.freeze({
  high: Object.freeze({
    shadowMapSize: 2048,
    contactShadows: true,
    environmentMap: true,
    particleCount: 2400,
    maxDpr: 2,
  }),
  medium: Object.freeze({
    shadowMapSize: 1024,
    contactShadows: true,
    environmentMap: true,
    particleCount: 1600,
    maxDpr: 1.5,
  }),
  low: Object.freeze({
    shadowMapSize: 512,
    contactShadows: false,
    environmentMap: false,
    particleCount: 800,
    maxDpr: 1,
  }),
});

/** Ordered worst -> best so we can compare ranks for promote/demote checks. */
export const PERF_TIER_ORDER = /** @type {const} */ (['low', 'medium', 'high']);
