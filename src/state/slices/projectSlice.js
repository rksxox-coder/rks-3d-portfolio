import { getProjectById, PROJECTS } from '@data/projects';

/**
 * @file Project slice. Tracks which project is currently highlighted
 * (hover/focus) in the 3D scene or HUD. Accepts either a Project
 * object or a project id - the slice resolves it against the catalog.
 */

/**
 * @typedef {import('@data/projects').Project} Project
 */

/**
 * @typedef {Object} ProjectState
 * @property {Project | null} activeProject  Currently focused project, or null.
 * @property {readonly Project[]} projects   All projects available to the experience.
 */

/**
 * @typedef {Object} ProjectActions
 * @property {(idOrProject: string | Project | null) => void} setActiveProject
 *   Set the active project. Accepts an id string, a Project object, or null to clear.
 * @property {() => void} clearActiveProject Convenience for `setActiveProject(null)`.
 */

/** @typedef {ProjectState & ProjectActions} ProjectSlice */

/** @type {ProjectState} */
const initial = {
  activeProject: null,
  projects: PROJECTS,
};

/**
 * @type {import('zustand').StateCreator<
 *   ProjectSlice,
 *   [['zustand/devtools', never], ['zustand/subscribeWithSelector', never]],
 *   [],
 *   ProjectSlice
 * >}
 */
export const createProjectSlice = (set, get) => ({
  ...initial,

  setActiveProject: (idOrProject) => {
    /** @type {Project | null} */
    let next = null;

    if (idOrProject == null) {
      next = null;
    } else if (typeof idOrProject === 'string') {
      next = getProjectById(idOrProject) ?? null;
      if (!next && import.meta.env.DEV) {
        console.warn(`[projectSlice] Unknown project id: "${idOrProject}"`);
      }
    } else if (typeof idOrProject === 'object' && 'id' in idOrProject) {
      next = idOrProject;
    }

    if (get().activeProject?.id === next?.id) return; // no-op
    set({ activeProject: next }, false, 'project/setActive');
  },

  clearActiveProject: () => {
    if (get().activeProject == null) return;
    set({ activeProject: null }, false, 'project/clearActive');
  },
});

/* ------------------------------------------------------------------ */
/* Selectors                                                           */
/* ------------------------------------------------------------------ */

/** @param {ProjectSlice} s */
export const selectActiveProject = (s) => s.activeProject;
/** @param {ProjectSlice} s */
export const selectProjects = (s) => s.projects;
