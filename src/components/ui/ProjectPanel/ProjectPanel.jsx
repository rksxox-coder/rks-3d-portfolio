import { useStore, selectActiveProject } from '@state/useStore';

/**
 * Slide-in panel that surfaces the currently selected project. Hidden
 * (and untabbable) when `activeProject` is null.
 */
export function ProjectPanel() {
  const project = useStore(selectActiveProject);
  const clearActiveProject = useStore((s) => s.clearActiveProject);

  const open = !!project;

  return (
    <aside
      aria-hidden={!open}
      className={[
        'pointer-events-none absolute right-6 top-1/2 z-30 w-80 -translate-y-1/2',
        'transition duration-500 ease-out',
        open
          ? 'pointer-events-auto translate-x-0 opacity-100'
          : 'translate-x-6 opacity-0',
      ].join(' ')}
    >
      <div className="hud-panel relative overflow-hidden p-5">
        <div className="hud-label mb-2">Project // {project?.year ?? '----'}</div>
        <h2 className="font-display text-2xl text-hud-text">
          {project?.title ?? '—'}
        </h2>
        <p className="mt-1 text-sm text-hud-accent">{project?.tagline}</p>

        <p className="mt-4 text-sm leading-relaxed text-hud-dim">
          {project?.summary}
        </p>

        {project?.stack?.length ? (
          <ul className="mt-4 flex flex-wrap gap-1.5">
            {project.stack.map((tag) => (
              <li
                key={tag}
                className="rounded-sm border border-hud-border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-hud-dim"
              >
                {tag}
              </li>
            ))}
          </ul>
        ) : null}

        <button
          type="button"
          onClick={clearActiveProject}
          className="mt-5 font-mono text-[10px] uppercase tracking-[0.22em] text-hud-dim hover:text-hud-accent"
        >
          [ close ]
        </button>
      </div>
    </aside>
  );
}
