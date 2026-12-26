import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
  scope?: 'app' | 'section';
  fallbackTitleAr?: string;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public override state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'خطأ غير متوقع في عرض هذا الجزء',
    };
  }

  public override componentDidCatch(error: Error, info: ErrorInfo): void {
    // Log cleanly for diagnostics without crashing the application
    console.error('[TradingGame ErrorBoundary]', error, info.componentStack);
  }

  private readonly handleRetry = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
    this.props.onReset?.();
  };

  private readonly handleReload = (): void => {
    window.location.reload();
  };

  public override render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const isApp = this.props.scope === 'app';

    return (
      <div
        role="alert"
        className={`flex flex-col items-center justify-center text-center px-6 py-10 rounded-2xl border border-rose-500/20 bg-[#0F1623] ${
          isApp ? 'min-h-screen rounded-none border-0' : 'min-h-[260px] w-full'
        }`}
      >
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-semibold text-slate-100">
          {this.props.fallbackTitleAr ?? 'حدث خطأ مؤقت في العرض'}
        </h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">
          تم عزل الخطأ تلقائياً لحماية بياناتك واستمرار عمل التطبيق. يمكنك إعادة المحاولة مباشرة.
        </p>
        {this.state.errorMessage && (
          <p dir="ltr" className="mt-3 max-w-md rounded-lg bg-[#090D16] px-3 py-1.5 font-mono text-xs text-slate-500">
            {this.state.errorMessage}
          </p>
        )}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={this.handleRetry}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 active:scale-[0.98]"
          >
            <RefreshCw className="h-4 w-4" />
            إعادة المحاولة
          </button>
          {isApp && (
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-slate-800"
            >
              إعادة تحميل التطبيق
            </button>
          )}
        </div>
      </div>
    );
  }
}
