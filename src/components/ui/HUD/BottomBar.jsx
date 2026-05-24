import {
  useStore,
  useStoreShallow,
  selectGestureData,
  selectActiveProject,
  selectCurrentView,
} from '@state/useStore';

/**
 * Bottom HUD strip: live readouts for current view, gesture stream,
 * and the active project. Read-only - everything here is a subscriber.
 */
export function BottomBar() {
  const currentView = useStore(selectCurrentView);
  const activeProject = useStore(selectActiveProject);
  const gesture = useStoreShallow(selectGestureData);

  return (
    <footer className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6">
      {/* Left cluster: view + project */}
      <div className="hud-panel pointer-events-auto flex items-center gap-6 px-4 py-3">
        <Readout label="View" value={currentView} />
        <Divider />
        <Readout
          label="Project"
          value={activeProject ? activeProject.title : '—'}
          accent={!!activeProject}
        />
      </div>

      {/* Right cluster: gesture stream */}
      <div className="hud-panel pointer-events-auto flex items-center gap-6 px-4 py-3">
        <Readout
          label="Gesture"
          value={gesture.active ? 'Tracking' : 'Idle'}
          accent={gesture.active}
        />
        <Divider />
        <Readout label="x" value={gesture.x.toFixed(2)} mono />
        <Readout label="y" value={gesture.y.toFixed(2)} mono />
      </div>
    </footer>
  );
}

/**
 * @param {{
 *   label: string;
 *   value: string | number;
 *   accent?: boolean;
 *   mono?: boolean;
 * }} props
 */
function Readout({ label, value, accent = false, mono = false }) {
  return (
    <div className="flex flex-col">
      <span className="hud-label">{label}</span>
      <span
        className={[
          'hud-value',
          mono ? 'tabular-nums' : '',
          accent ? 'text-hud-accent' : '',
        ].join(' ')}
      >
        {value}
      </span>
    </div>
  );
}

function Divider() {
  return <span className="h-6 w-px bg-hud-border" aria-hidden="true" />;
}
