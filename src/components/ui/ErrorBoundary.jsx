import { Component } from 'react';

/**
 * Last-resort error boundary so a runtime error in the 3D scene
 * doesn't whitescreen the whole HUD. Renders a minimal message and
 * a reload affordance.
 *
 * @extends {Component<{ children: import('react').ReactNode }, { error: Error | null }>}
 */
export class ErrorBoundary extends Component {
  /** @param {{ children: import('react').ReactNode }} props */
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  /** @param {Error} error */
  static getDerivedStateFromError(error) {
    return { error };
  }

  /**
   * @param {Error} error
   * @param {import('react').ErrorInfo} info
   */
  componentDidCatch(error, info) {
    if (import.meta.env.DEV) {
      console.error('[ErrorBoundary]', error, info.componentStack);
    }
  }

  render() {
    if (this.state.error) {
      return (
        <div
          role="alert"
          className="absolute inset-0 z-[60] flex flex-col items-center justify-center bg-hud-bg p-8 text-center"
        >
          <div className="hud-label mb-2 text-hud-danger">runtime_error</div>
          <h1 className="font-display text-xl text-hud-text">
            Something broke in the experience.
          </h1>
          <p className="mt-2 max-w-md text-sm text-hud-dim">
            {this.state.error.message}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 rounded border border-hud-border px-4 py-2 font-mono text-xs uppercase tracking-[0.2em] text-hud-accent hover:bg-hud-panel"
          >
            Reload
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
