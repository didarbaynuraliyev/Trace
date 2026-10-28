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
      <main className="mx-auto flex h-full max-w-lg flex-col justify-center px-4">
        <ErrorBox message={this.state.error.message} onRetry={() => window.location.reload()} />
      </main>
    );
  }
}
