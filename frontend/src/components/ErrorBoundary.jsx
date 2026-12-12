import { Component } from 'react';

/**
 * Catches errors thrown while RENDERING its children and shows a fallback
 * instead of letting the whole page go blank.
 *
 * What it does NOT catch: errors inside event handlers, and failed network
 * requests. (TanStack Query already turns request failures into `error` values.)
 */
export default class ErrorBoundary extends Component {
  state = { hasError: false };

  // React calls this when a child throws during render: switch to the fallback.
  static getDerivedStateFromError() {
    return { hasError: true };
  }

  // Runs after the fallback is chosen. This is where a real app would report
  // the error to a monitoring service. For now it goes to the console.
  componentDidCatch(error, info) {
    console.error('UI error caught by ErrorBoundary:', error, info.componentStack);
  }

  reset = () => this.setState({ hasError: false });

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div
        role="alert"
        className={`rounded-xl border border-red-300 bg-red-50 p-4 text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200 ${this.props.className ?? ''}`}
      >
        <p className="font-semibold">{this.props.title ?? 'Something went wrong'}</p>
        <p className="mt-1 text-sm">
          This part of the page hit an unexpected problem. The rest of the app still works.
        </p>
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={this.reset}
            className="rounded-lg border border-red-400 px-3 py-1.5 text-sm font-medium transition hover:bg-red-100 dark:border-red-800 dark:hover:bg-red-900"
          >
            Try again
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-lg border border-red-400 px-3 py-1.5 text-sm font-medium transition hover:bg-red-100 dark:border-red-800 dark:hover:bg-red-900"
          >
            Reload page
          </button>
        </div>
      </div>
    );
  }
}