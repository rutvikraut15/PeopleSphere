import React, { createContext, useCallback, useContext, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X, AlertTriangle } from 'lucide-react';

type ToastVariant = 'success' | 'error' | 'warning' | 'info';

interface ToastItem {
  id: number;
  title: string;
  description?: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  showToast: (title: string, variant?: ToastVariant, description?: string) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (title: string, variant: ToastVariant = 'info', description?: string) => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev, { id, title, variant, description }]);
      setTimeout(() => dismiss(id), 4500);
    },
    [dismiss]
  );

  const iconMap: Record<ToastVariant, React.ReactNode> = {
    success: (
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-status-success">
        <CheckCircle2 className="h-4 w-4" />
      </div>
    ),
    error: (
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-status-danger">
        <AlertCircle className="h-4 w-4" />
      </div>
    ),
    warning: (
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-status-warning">
        <AlertTriangle className="h-4 w-4" />
      </div>
    ),
    info: (
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo">
        <Info className="h-4 w-4" />
      </div>
    ),
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto flex items-start gap-3 rounded-xl border border-line bg-white/95 backdrop-blur-md p-3.5 shadow-popover animate-toast-in"
          >
            {iconMap[toast.variant]}
            <div className="flex-1 min-w-0 pt-0.5">
              <p className="text-sm font-semibold text-ink leading-snug">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-ink-muted leading-relaxed">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              className="text-ink-muted hover:text-ink rounded-md p-1 transition-colors"
              aria-label="Close notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
