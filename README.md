# rks-3d-portfolio

Interactive 3D portfolio. React 18 + React Three Fiber + Tailwind + Zustand.

A dark cyan HUD frames a workspace where the camera flies between an
isometric overview and a focused close-up of a desktop monitor whose
screen is a real, interactive Tailwind dashboard portalled in via
drei's `<Html transform>`. An additive-blended particle field
surrounds the desk and reacts to pointer / hand-tracker input.

## Quick start

```bash
cd rks-3d-portfolio
npm install
npm run dev
```

Open the URL Vite prints (default `http://localhost:5173/`).

> **Common 404 on `/src/main.jsx`** - that means Vite started in the
> wrong directory. Always run from inside `rks-3d-portfolio/` (where
> `index.html` lives), not the workspace root.

## Scripts

| Script             | What it does                                   |
| ------------------ | ---------------------------------------------- |
| `npm run dev`      | Vite dev server with HMR                       |
| `npm run build`    | Production build to `dist/`                    |
| `npm run preview`  | Serve the production build locally             |
| `npm run lint`     | ESLint over `src/` (`.eslintrc.cjs`)           |

## Architecture

The full layout, state shape, boot sequence, and "how to add X" rules
live in [`ARCHITECTURE.md`](./ARCHITECTURE.md). The short version:

- **Two layers, one store.** A 3D layer (R3F) and a 2D HUD (Tailwind/DOM)
  render in parallel and never call each other directly - they only
  communicate through the Zustand slices in `src/state/`.
- **Slice pattern.** Each slice (`view`, `loading`, `gesture`, `project`,
  `perf`) owns its shape, actions, and selectors.
- **High-frequency producers bypass React.** Gesture and loader streams
  arrive at 60-120 Hz; the gesture reticle and the particle field
  subscribe imperatively via `useStore.subscribe` so they never
  trigger a React render.
- **Performance budgets are data.** A `PERF_TIERS` table in
  `utils/constants.js` drives shadow-map size, particle count,
  contact-shadow rendering, and IBL. drei's `<PerformanceMonitor>`
  demotes the tier on sustained frame-rate decline.

## Interaction model

- **Top-right toggle:** flip between `Global` and `Monitor` views.
- **Click the monitor:** zooms in and lets you interact with the
  dashboard. The pointer-events handoff means clicks fall through
  the `<Html>` portal to the bezel mesh while in global view.
- **"Back to Overview" button** in the dashboard titlebar zooms back
  out.
- **Move the cursor** in global view: particles within ~1.6 units of
  the projected gesture point swirl into a soft vortex with a slight
  radial pull.

## Production notes

- **No external HDRI.** The bezel IBL is generated procedurally from
  three.js's bundled `RoomEnvironment` via `PMREMGenerator`. No
  network fetches required for lighting.
- **DPR is capped at 2** by default; `<AdaptiveDpr>` may drop further
  under load.
- **Soft PCF shadows** at a tier-driven resolution (2048 / 1024 / 512).
- **ACES filmic tone mapping** with sRGB output color space.

## Project layout

```
src/
  App.jsx                 React root - lazy-loads Scene, mounts HUD + Preloader
  main.jsx                ReactDOM bootstrap
  components/
    three/                3D layer (everything inside <Canvas>)
    ui/                   2D layer (HUD, Dashboard, Preloader, ProjectPanel)
  hooks/                  useGestureBridge, usePerfTier, useViewTransition
  state/                  Zustand store + slices
  data/                   Project + dashboard catalog
  utils/                  Math + cross-cutting constants
  styles/                 Tailwind layers + HUD CSS classes
```
