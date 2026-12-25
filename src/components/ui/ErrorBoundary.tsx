import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ORIGINAL_ASSETS } from '../../lib/originalAssets';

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
    let displayMsg = 'An unexpected error occurred while displaying this view.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string; path?: string };
      if (parsed.error) {
        displayMsg = `Access or sync error (${parsed.operationType || 'operation'} on ${parsed.path || 'data'}): ${parsed.error}`;
      }
    } catch {
      if (error.message && error.message.length < 180) displayMsg = error.message;
    }
    return { hasError: true, message: displayMsg };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('BV Shop ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#FFFAFC] px-6 py-12">
          <div className="w-full max-w-md border border-[#EFDCE4] bg-white p-8 text-center">
            <img
              src={ORIGINAL_ASSETS.iconPink}
              alt="BV Shop"
              className="mx-auto mb-5 h-14 w-14 rounded-xl object-cover"
            />
            <h1 className="font-display text-2xl font-semibold text-[#2B2B2B]">
              Something interrupted your session
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#66585E]">{this.state.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-6 cursor-pointer bg-[#D41B5B] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#B8164E]"
            >
              Reload BV Shop
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
