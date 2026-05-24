import { DASHBOARD_PROJECTS } from '@data/dashboardProjects';
import { useStore } from '@state/useStore';
import { VIEWS } from '@utils/constants';

/**
 * @file Dashboard. The 2D HTML/Tailwind UI that's portalled onto the
 * monitor's screen surface via drei `<Html transform>`. Pure DOM - it
 * has no idea it's living inside a 3D scene, which is the whole point:
 * the same component could be mounted in a flat fallback overlay if
 * WebGL ever fails.
 *
 * Layout
 * ------
 *   ┌─ titlebar ──────────────────────────────────────────┐
 *   │ traffic lights · path                  [back btn]   │
 *   ├─────────────────────────────────────────────────────┤
 *   │  TERMINAL          │   ACTIVE PROJECTS              │
 *   │  metrics block     │   list of project rows         │
 *   ├─────────────────────────────────────────────────────┤
 *   │ statusbar                                            │
 *   └─────────────────────────────────────────────────────┘
 *
 * The exact pixel dimensions (1600x900) match the screen mesh
 * aspect ratio and the `<Html>` portal's `scale` so the dashboard
 * fills the screen face cleanly.
 */
export function Dashboard() {
  return (
    <div
      className="flex h-[900px] w-[1600px] flex-col overflow-hidden bg-[#04080d] font-mono text-hud-text"
      // The screen is part of a tone-mapped scene; bake in our own
      // selection color so the browser doesn't bleed through.
      style={{ colorScheme: 'dark' }}
    >
      <Titlebar />
      <main className="grid flex-1 grid-cols-12 gap-6 p-8">
        <section className="col-span-5 flex flex-col gap-6">
          <Terminal />
          <MetricsBlock />
        </section>
        <section className="col-span-7 flex flex-col gap-4">
          <SectionHeader label="Active projects" count={DASHBOARD_PROJECTS.length} />
          <div className="flex flex-col gap-4">
            {DASHBOARD_PROJECTS.map((p) => (
              <ProjectRow key={p.id} project={p} />
            ))}
          </div>
        </section>
      </main>
      <Statusbar />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Titlebar - traffic lights, breadcrumb, "Back to Overview" button.   */
/* ------------------------------------------------------------------ */

function Titlebar() {
  const setView = useStore((s) => s.setView);

  return (
    <header className="flex items-center justify-between border-b border-hud-border bg-[#070b12] px-6 py-3">
      <div className="flex items-center gap-4">
        {/* Traffic lights */}
        <div className="flex gap-1.5">
          <span className="h-3 w-3 rounded-full bg-[#ff5b6a]" />
          <span className="h-3 w-3 rounded-full bg-[#ffb547]" />
          <span className="h-3 w-3 rounded-full bg-[#5ef0a0]" />
        </div>
        <span className="text-sm text-hud-dim">
          rks@portfolio:<span className="text-hud-accent">~/dashboard</span>
        </span>
      </div>

      <div className="flex items-center gap-4">
        <span className="hud-label">monitor.dash v0.1</span>
        <button
          type="button"
          onClick={() => setView(VIEWS.GLOBAL)}
          className="group flex items-center gap-2 rounded border border-hud-border bg-[#0b1018] px-3 py-1.5 text-xs uppercase tracking-[0.2em] text-hud-dim transition hover:border-hud-accent/60 hover:text-hud-accent"
        >
          <ArrowLeftIcon />
          <span>Back to Overview</span>
        </button>
      </div>
    </header>
  );
}

function ArrowLeftIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
      className="transition group-hover:-translate-x-0.5"
    >
      <path
        d="M7 2L3 6L7 10"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Terminal - mock shell session with a blinking caret.                */
/* ------------------------------------------------------------------ */

function Terminal() {
  return (
    <div className="hud-panel relative flex flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-hud-border/60 px-4 py-2">
        <span className="hud-label">terminal · zsh</span>
        <span className="hud-label">PID 4821</span>
      </div>
      <pre className="m-0 px-4 py-3 text-[13px] leading-relaxed">
        <Line prompt>
          <span className="text-hud-text">deploy</span>
          <span className="text-hud-dim"> --prod --region eu-west-1</span>
        </Line>
        <Line ok>build               complete (2.4s)</Line>
        <Line ok>tests               482 / 482 passing</Line>
        <Line ok>bundle              318 kB gzip</Line>
        <Line ok>shipped             v2.7.0 to edge</Line>
        <Line muted>{'\u00a0'}</Line>
        <Line prompt>
          <span className="text-hud-text">audit</span>
          <span className="text-hud-dim"> redirects --watch</span>
        </Line>
        <Line warn>3 redirect loops detected, see panel →</Line>
        <Line>
          <span className="inline-flex items-center gap-1">
            <span className="text-hud-accent">$</span>
            <span className="inline-block h-[14px] w-[7px] -translate-y-px bg-hud-accent animate-caret" />
          </span>
        </Line>
      </pre>
    </div>
  );
}

/**
 * @param {{
 *   children: import('react').ReactNode;
 *   prompt?: boolean;
 *   ok?: boolean;
 *   warn?: boolean;
 *   muted?: boolean;
 * }} props
 */
function Line({ children, prompt, ok, warn, muted }) {
  let glyph = ' ';
  let glyphClass = 'text-hud-dim';
  if (prompt) {
    glyph = '$';
    glyphClass = 'text-hud-accent';
  } else if (ok) {
    glyph = '✓';
    glyphClass = 'text-hud-ok';
  } else if (warn) {
    glyph = '!';
    glyphClass = 'text-hud-warn';
  }

  return (
    <div className={`flex gap-3 ${muted ? 'text-hud-dim' : ''}`}>
      <span className={`w-3 select-none ${glyphClass}`}>{glyph}</span>
      <span className="flex-1">{children}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Metrics block - small ops dashboard tile.                           */
/* ------------------------------------------------------------------ */

const METRICS = /** @type {const} */ ([
  { label: 'uptime', value: '99.97%', tone: 'ok' },
  { label: 'p99', value: '128 ms', tone: 'ok' },
  { label: 'qps', value: '2,140', tone: 'neutral' },
  { label: 'build', value: '2.4 s', tone: 'neutral' },
  { label: 'errors / 24h', value: '12', tone: 'warn' },
  { label: 'cold starts', value: '0', tone: 'ok' },
]);

function MetricsBlock() {
  return (
    <div className="hud-panel flex-1 overflow-hidden">
      <div className="flex items-center justify-between border-b border-hud-border/60 px-4 py-2">
        <span className="hud-label">metrics · last 24h</span>
        <span className="hud-label text-hud-accent">live</span>
      </div>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 px-4 py-4">
        {METRICS.map((m) => (
          <div key={m.label} className="flex items-baseline justify-between">
            <dt className="hud-label">{m.label}</dt>
            <dd
              className={[
                'font-mono text-base tabular-nums',
                m.tone === 'ok' && 'text-hud-ok',
                m.tone === 'warn' && 'text-hud-warn',
                m.tone === 'neutral' && 'text-hud-text',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              {m.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* SectionHeader + ProjectRow                                          */
/* ------------------------------------------------------------------ */

/** @param {{ label: string; count: number }} props */
function SectionHeader({ label, count }) {
  return (
    <div className="flex items-center justify-between">
      <h2 className="font-display text-sm uppercase tracking-[0.28em] text-hud-text">
        {label}
      </h2>
      <span className="hud-label">{count} tracked</span>
    </div>
  );
}

/** @type {Record<import('@data/dashboardProjects').DashboardStatus, string>} */
const STATUS_DOT = {
  scanning: 'bg-hud-accent shadow-[0_0_10px_rgba(124,243,255,0.7)]',
  live: 'bg-hud-ok shadow-[0_0_10px_rgba(94,240,160,0.6)]',
  idle: 'bg-hud-dim',
  error: 'bg-hud-danger shadow-[0_0_10px_rgba(255,91,106,0.6)]',
};

/** @type {Record<import('@data/dashboardProjects').DashboardStatus, string>} */
const STATUS_TEXT = {
  scanning: 'text-hud-accent',
  live: 'text-hud-ok',
  idle: 'text-hud-dim',
  error: 'text-hud-danger',
};

/** @param {{ project: import('@data/dashboardProjects').DashboardProject }} props */
function ProjectRow({ project }) {
  const label = project.statusLabel ?? project.status;
  return (
    <article className="hud-panel relative flex flex-col gap-3 px-5 py-4 transition hover:border-hud-accent/40">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span
            className={[
              'inline-block h-2 w-2 rounded-full',
              STATUS_DOT[project.status],
            ].join(' ')}
            aria-hidden="true"
          />
          <h3 className="font-display text-base text-hud-text">
            {project.name}
          </h3>
        </div>
        <span
          className={[
            'font-mono text-[10px] uppercase tracking-[0.22em]',
            STATUS_TEXT[project.status],
          ].join(' ')}
        >
          {label}
        </span>
      </header>

      <dl className="grid grid-cols-4 gap-x-4">
        {project.metrics.map((m) => (
          <div key={m.label} className="flex flex-col gap-0.5">
            <dt className="hud-label">{m.label}</dt>
            <dd className="font-mono text-sm tabular-nums text-hud-text">
              {m.value}
            </dd>
          </div>
        ))}
      </dl>

      {project.status === 'scanning' && typeof project.progress === 'number' ? (
        <ProgressBar value={project.progress} />
      ) : null}
    </article>
  );
}

/** @param {{ value: number }} props - value is in [0, 1]. */
function ProgressBar({ value }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <div className="flex items-center gap-3">
      <div className="relative h-1 flex-1 overflow-hidden bg-hud-border/50">
        <div
          className="absolute inset-y-0 left-0 bg-hud-accent"
          style={{ width: `${pct}%` }}
        />
        {/* Animated sheen so 'scanning' reads as in-progress. */}
        <div
          className="absolute inset-y-0 left-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-scan"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="font-mono text-[10px] tabular-nums text-hud-dim">
        {pct.toString().padStart(2, '0')}%
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Statusbar                                                           */
/* ------------------------------------------------------------------ */

function Statusbar() {
  return (
    <footer className="flex items-center justify-between border-t border-hud-border bg-[#070b12] px-6 py-2 text-[11px]">
      <div className="flex items-center gap-4 text-hud-dim">
        <span>
          <span className="text-hud-ok">●</span> connected
        </span>
        <span>region eu-west-1</span>
        <span>node 22.6.0</span>
      </div>
      <div className="flex items-center gap-4 text-hud-dim">
        <span>UTC 14:08:42</span>
        <span className="text-hud-accent">main</span>
      </div>
    </footer>
  );
}

export default Dashboard;
