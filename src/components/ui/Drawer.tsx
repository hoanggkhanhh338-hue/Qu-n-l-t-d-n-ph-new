import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  widthClass?: string;
  headerExtra?: React.ReactNode;
  children: React.ReactNode;
}

export const Drawer: React.FC<DrawerProps> = ({
  open,
  onClose,
  title,
  subtitle,
  widthClass = 'max-w-xl',
  headerExtra,
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end md:items-stretch md:justify-end bg-[#1C1917]/60 dark:bg-[#05080F]/75 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`animate-sheet-up md:animate-slide-right w-full ${widthClass} max-h-[90vh] md:max-h-full md:h-full rounded-t-2xl md:rounded-none bg-white dark:bg-[#131926] border-t md:border-t-0 md:border-l border-[#E7E5E4] dark:border-slate-800/90 shadow-2xl dark:shadow-black/60 flex flex-col overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="md:hidden flex justify-center pt-2.5 pb-1 bg-[#F8F7F4] dark:bg-[#0D121C] shrink-0">
          <span
            className="w-10 h-1 rounded-full bg-stone-300 dark:bg-slate-700"
            aria-hidden="true"
          />
        </div>
        <div className="px-4 sm:px-6 py-3.5 md:py-5 border-b border-[#E7E5E4] dark:border-slate-800/80 bg-[#F8F7F4]/80 dark:bg-[#0D121C]/90 space-y-3 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-semibold text-stone-900 dark:text-[#F8FAFC] truncate">
                {title}
              </h3>
              {subtitle && (
                <p className="mt-0.5 text-xs sm:text-sm text-stone-500 dark:text-[#94A3B8] truncate">
                  {subtitle}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center -mr-2 -my-1.5 rounded-xl text-stone-400 dark:text-[#94A3B8] hover:text-stone-700 hover:bg-stone-200/60 dark:hover:text-[#F8FAFC] dark:hover:bg-slate-800/70 transition-colors cursor-pointer shrink-0"
              aria-label="Đóng bảng chi tiết"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          {headerExtra}
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] md:pb-6 scrollbar-thin">
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
};
