import React, { useState } from 'react';
import { Download, Share, PlusSquare, CheckCircle2, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'sidebar' | 'sheet' | 'compact';
  onDone?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'sheet',
  onDone,
}) => {
  const { canInstall, isIOS, isInstalled, promptInstall } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'compact') return null;
    return (
      <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/80 px-3 py-2.5 text-xs font-medium text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
        <CheckCircle2 className="h-4 w-4 shrink-0" />
        <span>Ứng dụng đã được cài đặt trên thiết bị</span>
      </div>
    );
  }

  const handleInstallClick = async () => {
    if (canInstall) {
      const ok = await promptInstall();
      if (ok) onDone?.();
      return;
    }
    setShowGuide((prev) => !prev);
  };

  if (variant === 'sidebar') {
    return (
      <div className="space-y-2">
        <button
          type="button"
          onClick={handleInstallClick}
          className="flex w-full items-center gap-2.5 rounded-lg border border-blue-500/30 bg-blue-600/15 px-3 py-2 text-xs font-semibold text-blue-200 transition hover:bg-blue-600/25"
        >
          <Smartphone className="h-4 w-4 shrink-0 text-blue-400" />
          <span className="truncate">Cài đặt App (Màn hình chính)</span>
        </button>
        {showGuide && (
          <div className="rounded-lg border border-slate-700 bg-slate-900/95 p-2.5 text-[11px] leading-relaxed text-slate-300">
            <div className="mb-1 flex items-center justify-between font-semibold text-white">
              <span>{isIOS ? 'Hướng dẫn trên iOS Safari' : 'Hướng dẫn cài đặt'}</span>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="rounded p-0.5 text-slate-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            {isIOS ? (
              <p>
                Nhấn nút <strong>Chia sẻ</strong> (hình vuông có mũi tên lên) ở thanh Safari, sau đó chọn{' '}
                <strong>Thêm vào MH chính</strong>.
              </p>
            ) : (
              <p>
                Mở menu trình duyệt (dấu 3 chấm) và chọn <strong>Cài đặt ứng dụng</strong> hoặc{' '}
                <strong>Thêm vào màn hình chính</strong>.
              </p>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleInstallClick}
        className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/80 px-3.5 py-2.5 text-left text-sm font-semibold text-blue-700 transition hover:bg-blue-100/80 active:scale-[0.99] dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300"
      >
        <span className="flex items-center gap-2.5">
          <Download className="h-4 w-4 shrink-0" />
          <span>{canInstall ? 'Cài đặt ứng dụng về máy' : 'Thêm vào màn hình chính'}</span>
        </span>
        <span className="rounded-md bg-blue-600 px-2 py-0.5 text-[11px] font-semibold text-white">
          PWA
        </span>
      </button>

      {showGuide && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
          <div className="mb-1.5 flex items-center justify-between font-semibold text-slate-900 dark:text-white">
            <span>{isIOS ? 'Cài đặt trên iPhone / iPad (Safari)' : 'Cách thêm vào màn hình chính'}</span>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          {isIOS ? (
            <ol className="space-y-1.5 text-slate-600 dark:text-slate-300">
              <li className="flex items-center gap-2">
                <Share className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
                <span>1. Nhấn biểu tượng Chia sẻ ở thanh dưới Safari</span>
              </li>
              <li className="flex items-center gap-2">
                <PlusSquare className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
                <span>2. Chọn &ldquo;Thêm vào MH chính&rdquo; (Add to Home Screen)</span>
              </li>
            </ol>
          ) : (
            <p className="text-slate-600 dark:text-slate-300">
              Mở menu trình duyệt Chrome/Edge và chọn <strong>&ldquo;Cài đặt ứng dụng&rdquo;</strong> hoặc{' '}
              <strong>&ldquo;Thêm vào màn hình chính&rdquo;</strong> để sử dụng toàn màn hình như ứng dụng gốc.
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-[calc(3.75rem+env(safe-area-inset-top))] left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-amber-300 bg-amber-50/95 px-3.5 py-1.5 text-xs font-semibold text-amber-900 shadow-lg backdrop-blur-md dark:border-amber-700/80 dark:bg-amber-950/95 dark:text-amber-200"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>Đang ngoại tuyến — hiển thị dữ liệu đã lưu</span>
    </div>
  );
};
