import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  maxWidthClass = 'max-w-lg',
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto bg-[#1C1917]/65 dark:bg-[#05080F]/75 backdrop-blur-[3px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`animate-modal-in w-full ${maxWidthClass} max-h-[90vh] flex flex-col my-auto rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 shadow-2xl dark:shadow-black/60 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] ring-1 ring-stone-900/5 dark:ring-white/5 overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[#E7E5E4] dark:border-slate-800/80 bg-[#F8F7F4]/80 dark:bg-[#0D121C]/90 shrink-0">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-stone-900 dark:text-[#F8FAFC] leading-snug">
              {title}
            </h3>
            {subtitle && (
              <p className="mt-0.5 text-xs sm:text-sm text-stone-500 dark:text-[#94A3B8]">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center -mr-2 -my-1.5 rounded-xl text-stone-400 dark:text-[#94A3B8] hover:text-stone-700 hover:bg-stone-200/60 dark:hover:text-[#F8FAFC] dark:hover:bg-slate-800/70 transition-colors cursor-pointer shrink-0"
            aria-label="Đóng hộp thoại"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>
        <div className="flex-1 min-h-0 p-4 sm:p-6 overflow-y-auto scrollbar-thin">
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
};

interface ImageLightboxProps {
  imageUrl: string | null;
  title?: string;
  onClose: () => void;
}

export const ImageLightbox: React.FC<ImageLightboxProps> = ({
  imageUrl,
  title = 'Xem hình ảnh chi tiết',
  onClose,
}) => {
  return (
    <Modal open={Boolean(imageUrl)} onClose={onClose} title={title} maxWidthClass="max-w-2xl">
      {imageUrl && (
        <div className="flex flex-col items-center gap-4">
          <div className="w-full rounded-xl border border-[#E7E5E4] dark:border-slate-800/90 bg-[#F8F7F4] dark:bg-[#0B0F17] overflow-hidden flex items-center justify-center p-2">
            <img
              src={imageUrl}
              alt={title}
              referrerPolicy="no-referrer"
              className="max-h-[68vh] w-auto object-contain rounded-lg"
            />
          </div>
        </div>
      )}
    </Modal>
  );
};
