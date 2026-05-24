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
   (e.g. the gesture reticle) subscribe imperatively via `useStore.subscribe`.
5. **JSDoc everywhere.** This is a JS codebase, but every public surface
   carries a typedef so editors give the same DX as TypeScript would.

## Directory layout

```
rks-3d-portfolio/
├── index.html
├── package.json
├── vite.config.js              # Path aliases: @/, @three, @ui, @hooks, @state, @data, @utils
├── tailwind.config.js          # HUD palette, fonts, scan/pulseRing keyframes
├── postcss.config.js
├── jsconfig.json               # Mirrors vite aliases for editor IntelliSense
├── public/
│   └── favicon.svg
└── src/
    ├── main.jsx                # ReactDOM root, StrictMode, imports global styles
    ├── App.jsx                 # Composes Canvas + HUDShell + Preloader; wires gesture bridge
    │
    ├── components/
    │   ├── three/              # 3D layer - everything that lives inside <Canvas>
    │   │   ├── Scene.jsx               # Top-level composer (Suspense, Preload, AdaptiveDpr)
    │   │   ├── Camera/
    │   │   │   └── CameraRig.jsx       # Reads currentView, damps position/lookAt/fov per frame
    │   │   ├── Environment/
    │   │   │   └── Lighting.jsx        # Ambient + directional + drei Environment IBL
    │   │   ├── Models/
    │   │   │   ├── GlobalStage.jsx     # Placeholder: ground + floating accents
    │   │   │   └── MonitorPlaceholder.jsx  # Placeholder for the monitor model
    │   │   ├── effects/
    │   │   │   └── LoadingBridge.jsx   # drei useProgress -> loading slice
    │   │   └── index.js                # Barrel
    │   │
    │   └── ui/                 # 2D layer - DOM overlay, never imports three.js
    │       ├── HUD/
    │       │   ├── HUDShell.jsx        # Composes the entire 2D layer
    │       │   ├── TopBar.jsx          # Brand + view switcher
    │       │   ├── BottomBar.jsx       # Live readouts (view, project, gesture x/y)
    │       │   ├── CornerBrackets.jsx  # Decorative L-corners
    │       │   └── GestureReticle.jsx  # DOM follower (imperative subscription)
    │       ├── Preloader/
    │       │   └── Preloader.jsx       # Fullscreen loader, gates the experience
    │       ├── ProjectPanel/
    │       │   └── ProjectPanel.jsx    # Slide-in panel for activeProject
    │       ├── ErrorBoundary.jsx       # Last-resort runtime safety net
    │       └── index.js                # Barrel
    │
    ├── hooks/
    │   ├── useGestureBridge.js         # Default pointer producer for the gesture bus
    │   └── useViewTransition.js        # Memoized view-switch API for HUD buttons
    │
    ├── state/
    │   ├── useStore.js                 # Root store: composes slices, applies middleware
    │   └── slices/
    │       ├── viewSlice.js            # currentView, isTransitioning, setView, toggleView
    │       ├── loadingSlice.js         # loadingProgress, isLoaded, loadingMessage
    │       ├── gestureSlice.js         # gestureData {x, y, active}, gestureSource
    │       └── projectSlice.js         # activeProject (resolves id|Project|null)
    │
    ├── data/
    │   ├── projects.js                 # Project typedef + frozen catalog + getProjectById
    │   └── index.js
    │
    ├── utils/
    │   ├── constants.js                # VIEWS, LOADING, GESTURE_DEFAULT (shared 3D <-> HUD)
    │   └── math.js                     # clamp, lerp, damp (frame-rate-independent)
    │
    └── styles/
        └── index.css                   # Tailwind layers + .hud-panel / .hud-scanlines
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
      clearActiveProject(): void; };
```

## Data flow

```
         producer                 store                consumer
  ┌─────────────────┐    set    ┌────────┐   subscribe ┌─────────────┐
  │ pointer / hand  │ ────────▶ │        │ ──────────▶ │ HUD modules │
  │ MediaPipe / OSC │           │  Zustand│             │ (React)     │
  └─────────────────┘           │  slices │             ├─────────────┤
                                │        │ subscribe   │ R3F frame   │
  ┌─────────────────┐    set    │        │ ──────────▶ │ loops       │
  │ drei useProgress│ ────────▶ │        │             │ (no rerender)│
  └─────────────────┘           └────────┘             └─────────────┘
```

## Adding a feature

- **New view (e.g. `keyboard`):** add the value to `VIEWS`, add a preset
  to `CameraRig.PRESETS`, add a button to `TopBar`.
- **New gesture source:** write a hook like `useGestureBridge` that
  pushes `{x, y, active}` to `setGesture`. Set `gestureSource` to
  identify the producer.
- **New global state:** create a slice in `state/slices/`, compose it in
  `useStore.js`, export its selectors from the same file.
