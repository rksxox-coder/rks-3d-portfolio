import { useViewTransition } from '@hooks/useViewTransition';
import { VIEWS } from '@utils/constants';

/**
 * Top HUD strip: brand mark on the left, view switcher on the right.
 * Stays out of the canvas's input path except for the explicit
 * `pointer-events-auto` regions on the controls.
 */
export function TopBar() {
  const { currentView, focusGlobal, focusMonitor, isTransitioning } =
    useViewTransition();

  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-6">
      {/* Brand mark */}
      <div className="hud-panel pointer-events-auto flex items-center gap-3 px-3 py-2">
        <span className="relative flex h-2 w-2">
          <span
            className={`absolute inset-0 rounded-full ${
              isTransitioning ? 'bg-hud-warn animate-pulseRing' : 'bg-hud-ok'
            }`}
          />
          <span
            className={`relative inline-flex h-2 w-2 rounded-full ${
              isTransitioning ? 'bg-hud-warn' : 'bg-hud-ok'
            }`}
          />
        </span>
        <span className="font-display text-sm tracking-wider text-hud-text">
          RKS<span className="text-hud-accent">.3D</span>
        </span>
        <span className="hud-label">portfolio_v0.1</span>
      </div>

      {/* View switcher */}
      <nav className="pointer-events-auto flex" aria-label="Camera view">
        <ViewButton
          label="Global"
          active={currentView === VIEWS.GLOBAL}
          onClick={focusGlobal}
        />
        <ViewButton
          label="Monitor"
          active={currentView === VIEWS.MONITOR}
          onClick={focusMonitor}
        />
      </nav>
    </header>
  );
}

/**
 * @param {{ label: string; active: boolean; onClick: () => void }} props
 */
function ViewButton({ label, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={[
        'hud-panel px-4 py-2 font-mono text-xs uppercase tracking-[0.18em] transition',
        'first:rounded-r-none last:rounded-l-none -ml-px first:ml-0',
        active
          ? 'text-hud-accent shadow-[inset_0_0_0_1px_rgba(124,243,255,0.45)]'
          : 'text-hud-dim hover:text-hud-text',
      ].join(' ')}
    >
      {label}
    </button>
  );
}
