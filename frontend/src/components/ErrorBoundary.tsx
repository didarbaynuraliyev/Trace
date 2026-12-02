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
      <main className="mx-auto grid w-full max-w-[37rem] content-start justify-items-start gap-4 px-6 py-14">
        <ErrorBox
          message="This page did not load. Check that Trace is still running in the terminal, then reload the page."
          onRetry={() => window.location.reload()}
          retryLabel="Reload the page"
        />
      </main>
    );
  }
}
