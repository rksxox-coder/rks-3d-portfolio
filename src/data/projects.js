/**
 * @file Project catalog. Decoupled from components so it can later
 * be sourced from a CMS or static JSON without touching the UI.
 */

/**
 * @typedef {'web' | 'realtime' | 'tooling' | 'experiment'} ProjectCategory
 */

/**
 * @typedef {Object} ProjectMedia
 * @property {string} poster   Path/URL to a poster image.
 * @property {string} [video]  Optional path/URL to a teaser video.
 * @property {string} [model]  Optional path to a glTF/GLB model loaded into the monitor view.
 */

/**
 * @typedef {Object} Project
 * @property {string}          id          Stable unique identifier (used as React key and route).
 * @property {string}          title       Display title.
 * @property {string}          tagline     One-liner shown in the HUD.
 * @property {string}          summary     Short paragraph for the detail panel.
 * @property {ProjectCategory} category    Used for grouping/filtering.
 * @property {string[]}        stack       Tech stack tags rendered as chips.
 * @property {ProjectMedia}    media       Media assets associated with the project.
 * @property {string}          [url]       Optional external link.
 * @property {number}          year        Year shipped.
 */

/** @type {readonly Project[]} */
export const PROJECTS = Object.freeze([
  {
    id: 'aurora',
    title: 'Aurora',
    tagline: 'Real-time particle compositor.',
    summary:
      'A WebGPU-driven compositor that streams particle simulations across multiple displays with sub-frame latency.',
    category: 'realtime',
    stack: ['WebGPU', 'WGSL', 'React', 'Rust'],
    media: { poster: '/projects/aurora/poster.jpg' },
    year: 2025,
  },
  {
    id: 'orbital',
    title: 'Orbital',
    tagline: 'Gesture-native control surface.',
    summary:
      'A camera + ML pipeline that turns hand pose into a 6-DOF input stream, exposed as a generic gesture bus.',
    category: 'experiment',
    stack: ['MediaPipe', 'WebRTC', 'Zustand', 'R3F'],
    media: { poster: '/projects/orbital/poster.jpg' },
    year: 2025,
  },
  {
    id: 'monolith',
    title: 'Monolith',
    tagline: 'Design-system-as-a-runtime.',
    summary:
      'A token-driven design system that compiles to themeable shaders, CSS, and native styles from a single source of truth.',
    category: 'tooling',
    stack: ['TypeScript', 'GLSL', 'Style Dictionary'],
    media: { poster: '/projects/monolith/poster.jpg' },
    year: 2024,
  },
]);

/**
 * Look up a project by id.
 * @param {string} id
 * @returns {Project | undefined}
 */
export function getProjectById(id) {
  return PROJECTS.find((p) => p.id === id);
}
