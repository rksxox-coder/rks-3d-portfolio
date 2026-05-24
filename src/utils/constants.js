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
