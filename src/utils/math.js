/**
 * @file Pure math helpers. Kept dependency-free so they can be reused
 * inside hot loops (useFrame) without pulling in three.js types.
 */

/**
 * Clamp a number into [min, max].
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export const clamp = (value, min, max) =>
  value < min ? min : value > max ? max : value;

/**
 * Linear interpolation.
 * @param {number} a
 * @param {number} b
 * @param {number} t   Interpolation factor in [0, 1].
 * @returns {number}
 */
export const lerp = (a, b, t) => a + (b - a) * t;

/**
 * Frame-rate-independent damping. Use inside useFrame to ease a value
 * toward a target without snapping when the tab loses focus.
 *
 * @param {number} current
 * @param {number} target
 * @param {number} smoothing  Higher = snappier. 6-12 feels natural.
 * @param {number} delta      Seconds since the last frame.
 * @returns {number}
 */
export const damp = (current, target, smoothing, delta) =>
  lerp(current, target, 1 - Math.exp(-smoothing * delta));
