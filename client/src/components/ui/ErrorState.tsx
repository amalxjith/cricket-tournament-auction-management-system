import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export default function ErrorState({ title = 'Could not load data', message, onRetry }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-xl border border-danger/25 bg-danger/[0.07] p-4 animate-fade-in"
    >
      <div className="w-10 h-10 rounded-lg bg-danger/15 flex items-center justify-center flex-shrink-0">
        <AlertTriangle className="w-5 h-5 text-danger" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-white font-semibold text-sm">{title}</p>
        <p className="text-muted text-sm mt-0.5 break-words">{message}</p>
      </div>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary flex-shrink-0">
          <RefreshCw className="w-4 h-4" />
          Retry
        </button>
      )}
    </div>
  );
}
