import { CornerBrackets } from './CornerBrackets.jsx';
import { TopBar } from './TopBar.jsx';
import { BottomBar } from './BottomBar.jsx';
import { GestureReticle } from './GestureReticle.jsx';
import { ProjectPanel } from '../ProjectPanel/ProjectPanel.jsx';

/**
 * The 2D HUD layer. Positioned absolutely above the canvas; overall
 * pointer-events default to none, individual modules opt-in to
 * receive input via `pointer-events-auto`. This keeps the canvas
 * fully interactive everywhere except on actual UI controls.
 *
 * @param {{ children?: import('react').ReactNode }} props
 */
export function HUDShell({ children }) {
  return (
    <div
      className="hud-scanlines pointer-events-none absolute inset-0 z-10 select-none"
      aria-label="Heads-up display"
    >
      <CornerBrackets />
      <TopBar />
      <BottomBar />
      <ProjectPanel />
      <GestureReticle />
      {children}
    </div>
  );
}
