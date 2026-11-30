import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Application ErrorBoundary caught error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      let displayMsg = 'Something went wrong while loading farm records. Please refresh and try again.';
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string; operationType?: string };
        if (parsed?.error) {
          displayMsg = `Database request could not be completed (${parsed.operationType || 'read'}): ${parsed.error}`;
        }
      } catch {
        // Use plain user-facing message
      }

      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#FAF9F6] text-[#181A16]">
          <div className="max-w-md w-full bg-white border border-[#E4E0D8] rounded-xl p-6 space-y-4 text-center">
            <h1 className="font-display text-xl font-bold">Unable to Load Farm Data</h1>
            <p className="text-sm text-[#5C5E56] leading-relaxed">{displayMsg}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="px-4 py-2 rounded-lg bg-[#1B4D3E] text-white text-sm font-semibold hover:bg-[#153D31] cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
