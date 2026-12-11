import React from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error';
  message: string;
}

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-18 right-4 md:right-6 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`animate-modal-in pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-xl border shadow-xl ring-1 ring-stone-900/5 dark:ring-white/5 bg-white/95 dark:bg-[#1C1917]/95 backdrop-blur-md ${
            toast.type === 'success'
              ? 'border-emerald-200 dark:border-emerald-800/70'
              : 'border-rose-200 dark:border-rose-800/70'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-[#B91C1C] dark:text-rose-400 shrink-0 mt-0.5" />
          )}
          <p className="text-xs sm:text-sm text-stone-800 dark:text-stone-100 flex-1 leading-snug font-medium">
            {toast.message}
          </p>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            className="text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 cursor-pointer"
            aria-label="Đóng thông báo"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};
