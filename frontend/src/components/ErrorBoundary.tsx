import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ErrorBox } from './ui';

export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <main className="px-6 py-14 max-md:px-4">
        <ErrorBox
          message="This page did not load. Check that Trace is still running in the terminal, then reload the page."
          onRetry={() => window.location.reload()}
          retryLabel="Reload the page"
        />
      </main>
    );
  }
}
