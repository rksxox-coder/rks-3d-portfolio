/**
 * @file Dashboard projects. These are the *operational* readouts shown
 * on the in-scene monitor (rows audited, frame budget, etc.) and are a
 * different concept from the portfolio Projects in `projects.js`,
 * which are showcase entries surfaced by the HUD ProjectPanel.
 */

/**
 * @typedef {'scanning' | 'live' | 'idle' | 'error'} DashboardStatus
 */

/**
 * @typedef {Object} DashboardMetric
 * @property {string} label   Human-readable label, lowercase.
 * @property {string} value   Pre-formatted value (so the consumer
 *                            doesn't need to know the unit/locale).
 */

/**
 * @typedef {Object} DashboardProject
 * @property {string}             id        Stable id (React key).
 * @property {string}             name      Display name.
 * @property {DashboardStatus}    status    Drives the status pill color.
 * @property {string}             [statusLabel] Optional override label
 *                                              (defaults to humanized status).
 * @property {DashboardMetric[]}  metrics   Two-column metric list.
 * @property {number}             [progress] [0..1] for `scanning` status.
 */

/** @type {readonly DashboardProject[]} */
export const DASHBOARD_PROJECTS = Object.freeze([
  {
    id: 'redirect-auditor',
    name: 'Redirect Link Auditor',
    status: 'scanning',
    statusLabel: 'scanning',
    progress: 0.78,
    metrics: [
      { label: 'rows audited', value: '12,481' },
      { label: 'redirect loops', value: '3' },
      { label: 'broken targets', value: '27' },
      { label: 'avg hops', value: '1.4' },
    ],
  },
  {
    id: 'aurora',
    name: 'Aurora Compositor',
    status: 'live',
    metrics: [
      { label: 'frame budget', value: '16.0 ms' },
      { label: 'shaders', value: '142' },
      { label: 'gpu mem', value: '212 mb' },
      { label: 'fps p99', value: '118' },
    ],
  },
  {
    id: 'orbital',
    name: 'Orbital Gesture Bus',
    status: 'idle',
    statusLabel: 'standby',
    metrics: [
      { label: 'producers', value: '0 / 3' },
      { label: 'last sample', value: '—' },
      { label: 'sample rate', value: '0 hz' },
    ],
  },
]);
