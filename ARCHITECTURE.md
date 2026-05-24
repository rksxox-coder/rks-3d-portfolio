# Architecture

> Interactive 3D portfolio. React 18 + React Three Fiber + Tailwind + Zustand.
> This document is the contract for where things live and why.

## Design principles

1. **Two layers, one store.** The 3D world (R3F) and the 2D HUD (Tailwind/DOM)
   render in parallel and never call each other directly — they only
   communicate through the Zustand store. Either layer can be replaced
   without touching the other.
2. **Slice pattern for state.** Each slice owns its shape, actions, and
   selectors. Adding a new feature means adding a slice, not editing a
   monolith.
3. **Selectors are part of the API.** Every slice exports named selectors so
   subscribers stay narrow and re-renders stay cheap.
4. **High-frequency producers bypass React.** Gesture / loader streams
   arrive at 60–120 Hz. Consumers that don't need React reconciliation
   (e.g. the gesture reticle, the particle frame loop) subscribe
   imperatively via `useStore.subscribe`.
5. **Performance budgets are data.** A `perfTier` slice + `PERF_TIERS`
   constant table drive shadow-map resolution, particle count, and
   contact-shadow rendering. Adding a new device class is a one-file change.
6. **JSDoc everywhere.** This is a JS codebase, but every public surface
   carries a typedef so editors give the same DX as TypeScript would.

## Directory layout

```
rks-3d-portfolio/
├── index.html
├── package.json
├── vite.config.js              # Path aliases: @/, @three, @ui, @hooks, @state, @data, @utils
├── tailwind.config.js          # HUD palette, fonts, scan/pulseRing/caret keyframes
├── postcss.config.js
├── jsconfig.json               # Mirrors vite aliases for editor IntelliSense
├── public/
│   └── favicon.svg
└── src/
    ├── main.jsx                # ReactDOM root, StrictMode, imports global styles
    ├── App.jsx                 # Lazy-loads Scene; mounts HUDShell + Preloader; wires gesture bridge
    │
    ├── components/
    │   ├── three/              # 3D layer - owns the <Canvas> itself
    │   │   ├── Scene.jsx               # <Canvas> + tone mapping / shadows / DPR + composes children
    │   │   ├── Camera/
    │   │   │   └── CameraController.jsx # Reads currentView; lerp(position/lookAt/fov) per delta-scaled frame
    │   │   ├── Environment/
    │   │   │   ├── Lighting.jsx        # Ambient + shadow-casting directional + desk spotlight + IBL (tier-aware)
    │   │   │   └── Floor.jsx           # Receive-shadow plane + tier-gated ContactShadows + blueprint Grid
    │   │   ├── Models/
    │   │   │   ├── GlobalStage.jsx     # Placeholder: shadow-casting orbiting accents
    │   │   │   └── Monitor.jsx         # 3D monitor + drei <Html transform> portal hosting Dashboard
    │   │   ├── effects/
    │   │   │   ├── LoadingBridge.jsx     # drei useProgress -> loading slice
    │   │   │   ├── PerformanceGuard.jsx  # Mount-time tier pick + drei <PerformanceMonitor> demotion
    │   │   │   └── ProjectParticles.jsx  # Custom-shader field; reacts to gestureData; tier-sized count
    │   │   └── index.js                # Barrel
    │   │
    │   └── ui/                 # 2D layer - DOM overlay, never imports three.js
    │       ├── HUD/
    │       │   ├── HUDShell.jsx        # Composes the entire 2D layer
    │       │   ├── TopBar.jsx          # Brand + view switcher
    │       │   ├── BottomBar.jsx       # Live readouts (view, project, gesture x/y)
    │       │   ├── CornerBrackets.jsx  # Decorative L-corners
    │       │   └── GestureReticle.jsx  # DOM follower (imperative subscription)
    │       ├── Dashboard/
    │       │   └── Dashboard.jsx       # Tailwind dashboard portalled onto the 3D monitor screen
    │       ├── Preloader/
    │       │   └── Preloader.jsx       # Cinematic overlay; useProgress + isLoaded; two-stage fade
    │       ├── ProjectPanel/
    │       │   └── ProjectPanel.jsx    # Slide-in panel for activeProject
    │       ├── ErrorBoundary.jsx       # Last-resort runtime safety net
    │       └── index.js                # Barrel
    │
    ├── hooks/
    │   ├── useGestureBridge.js         # Default pointer producer for the gesture bus
    │   ├── usePerfTier.js              # Convenience selectors over the perf slice
    │   └── useViewTransition.js        # Memoized view-switch API for HUD buttons
    │
    ├── state/
    │   ├── useStore.js                 # Root store: composes slices, applies middleware
    │   └── slices/
    │       ├── viewSlice.js            # currentView, isTransitioning, setView, toggleView
    │       ├── loadingSlice.js         # loadingProgress, isLoaded, loadingMessage
    │       ├── gestureSlice.js         # gestureData {x, y, active}, gestureSource
    │       ├── projectSlice.js         # activeProject (resolves id|Project|null)
    │       └── perfSlice.js            # perfTier, perfBudget, isMobile, demote-only setter
    │
    ├── data/
    │   ├── projects.js                 # Portfolio Project typedef + frozen catalog + getProjectById
    │   ├── dashboardProjects.js        # Operational projects shown on the in-scene Dashboard
    │   └── index.js
    │
    ├── utils/
    │   ├── constants.js                # VIEWS, LOADING, GESTURE_DEFAULT, MOBILE_BREAKPOINT_PX, PERF_TIERS
    │   └── math.js                     # clamp, lerp, damp (frame-rate-independent)
    │
    └── styles/
        └── index.css                   # Tailwind layers + .hud-panel / .hud-scanlines / .monitor-html
```

## State shape

```ts
type AppState =
  // viewSlice
  & { currentView: 'global' | 'monitor';
      previousView: 'global' | 'monitor';
      isTransitioning: boolean;
      setView(v): void; toggleView(): void;
      setTransitioning(b): void; resetView(): void; }
  // loadingSlice
  & { loadingProgress: number; // [0..100]
      isLoaded: boolean;
      loadingMessage: string | null;
      setProgress(n): void; setMessage(s): void;
      markLoaded(): void; resetLoading(): void; }
  // gestureSlice
  & { gestureData: { x: number; y: number; active: boolean };
      gestureUpdatedAt: number;
      gestureSource: string | null;
      setGesture(partial): void; setGestureSource(s): void;
      clearGesture(): void; resetGesture(): void; }
  // projectSlice
  & { activeProject: Project | null;
      projects: readonly Project[];
      setActiveProject(idOrProject | null): void;
      clearActiveProject(): void; }
  // perfSlice
  & { perfTier: 'high' | 'medium' | 'low';
      perfBudget: { shadowMapSize, contactShadows, environmentMap, particleCount, maxDpr };
      isMobile: boolean;
      perfTierLocked: boolean;
      setPerfTier(t, opts?: { fromMonitor?: boolean }): void;
      setIsMobile(b): void; resetPerf(): void; };
```

## Boot sequence

```
  ┌──────────────────────────────────────────────────────┐
  │ main.jsx -> App.jsx                                  │
  │   Preloader paints immediately (overlay)             │
  │   <Suspense><Scene /></Suspense>  // chunk fetching  │
  └─────────────────┬────────────────────────────────────┘
                    │ Scene chunk arrives
                    ▼
  ┌──────────────────────────────────────────────────────┐
  │ <Canvas>                                             │
  │   <PerformanceGuard>                                 │
  │     mount: pick tier from size + DPR + cores         │
  │     drei <PerformanceMonitor> watches fps            │
  │   <Suspense> -> Lighting / Floor / Monitor / ...     │
  │   LoadingBridge: drei useProgress -> loadingSlice    │
  └─────────────────┬────────────────────────────────────┘
                    │ progress hits 100 (or 1.5s safety net)
                    ▼
  ┌──────────────────────────────────────────────────────┐
  │ Preloader fades:                                     │
  │   stage 1: content slides up + fades (500ms)         │
  │   stage 2: backdrop fades (400ms)                    │
  │   unmounts                                           │
  └──────────────────────────────────────────────────────┘
```

## Adding a feature

- **New view (e.g. `keyboard`):** add the value to `VIEWS`, add a preset
  to `CameraController.PRESETS`, add a button to `TopBar`.
- **New gesture source:** write a hook like `useGestureBridge` that
  pushes `{x, y, active}` to `setGesture`. Set `gestureSource` to
  identify the producer.
- **New perf tier (e.g. `ultra` for desktop GPUs):** add an entry to
  `PERF_TIERS` and to `PERF_TIER_ORDER`. Update `PerformanceGuard`'s
  mount-time heuristic if you want it picked automatically.
- **New global state:** create a slice in `state/slices/`, compose it in
  `useStore.js`, export its selectors from the same file.
