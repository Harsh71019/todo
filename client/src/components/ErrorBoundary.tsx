import { Component, ErrorInfo, ReactNode } from 'react';
import * as Sentry from '@sentry/react';
import SpotlightCard from './bits/SpotlightCard';
import SpecularButton from './bits/SpecularButton';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught rendering error:', error, errorInfo);
    Sentry.captureException(error, { contexts: { react: { componentStack: errorInfo.componentStack } } });
  }

  public render() {
    if (this.state.hasError) {
      return (
        <SpotlightCard
          spotlightColor="rgba(244, 63, 94, 0.25)"
          intensity={0.8}
          className="my-8 flex flex-col items-center justify-center rounded-3xl p-8 text-center"
        >
          <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          </div>
          <h2 className="mb-2 text-2xl font-semibold tracking-tight text-[var(--ink)]">Something went wrong</h2>
          <p className="mb-6 max-w-md text-sm text-[var(--ink-3)]">
            The application encountered an unexpected error while rendering this view.
          </p>
          <SpecularButton
            size="sm"
            tint="#f43f5e"
            tintOpacity={0.22}
            onClick={() => {
              this.setState({ hasError: false, error: null });
              window.location.reload();
            }}
          >
            Refresh Application
          </SpecularButton>
          {this.state.error && (
            <pre className="mt-6 w-full max-w-2xl overflow-x-auto rounded-2xl border border-[var(--line)] bg-black/40 p-4 text-left font-mono text-xs text-rose-300">
              {this.state.error.message}
            </pre>
          )}
        </SpotlightCard>
      );
    }

    return this.props.children;
  }
}
