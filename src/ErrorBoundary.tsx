import { Component, type ErrorInfo, type ReactNode } from 'react';

type Props = { children: ReactNode };

type State = { error: Error | null };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-red-50 text-red-900 p-8 font-mono text-sm">
          <h1 className="text-lg font-bold mb-2">Something broke while rendering the app</h1>
          <pre className="whitespace-pre-wrap break-words bg-white border border-red-200 rounded p-4">
            {this.state.error.message}
          </pre>
          <p className="mt-4 text-red-700">
            Open the browser devtools console (F12) for the full stack trace.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}
