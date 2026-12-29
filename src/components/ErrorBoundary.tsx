import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RotateCcw, ShieldAlert } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected interface error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('AarogyNet UI boundary caught error:', error, info.componentStack);
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
    if (typeof window !== 'undefined') {
      window.location.href = '/';
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="an-depth-1 mx-auto my-16 max-w-lg border-[#D9AEB2] p-6">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[var(--an-crimson-ink)]" aria-hidden="true" />
            <div>
              <h1 className="font-editorial text-[20px] font-bold text-[var(--an-ink)]">
                Unable to render this view
              </h1>
              <p className="mt-1.5 text-[15px] leading-relaxed text-[var(--an-ink-muted)]">
                AarogyNet encountered an unexpected error while displaying this screen. Your underlying surveillance dataset and local analyst notes are unaffected.
              </p>
              <p className="mt-3 rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] px-3 py-2 font-mono text-[12px] text-[var(--an-ink-muted)]">
                {this.state.message}
              </p>
              <button
                type="button"
                onClick={this.handleReset}
                className="an-btn-primary mt-4"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Return to Overview
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
