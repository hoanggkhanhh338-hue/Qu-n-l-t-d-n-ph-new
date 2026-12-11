import React from 'react';

export const SkeletonBlock: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    className={`animate-pulse rounded-lg bg-slate-200/80 dark:bg-slate-800/80 ${className}`}
  />
);

export const AppShellSkeleton: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#F4F6F9] dark:bg-[#090D16] flex">
      {/* Deep Navy Slate Sidebar Skeleton */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#0B1120] border-r border-slate-800/80 p-4 space-y-6">
        <div className="flex items-center gap-3 px-1">
          <div className="w-9 h-9 rounded-xl bg-slate-800 animate-pulse" />
          <div className="space-y-1.5 flex-1">
            <div className="h-3.5 w-28 rounded bg-slate-800 animate-pulse" />
            <div className="h-2.5 w-20 rounded bg-slate-800/70 animate-pulse" />
          </div>
        </div>
        <div className="h-9 rounded-lg bg-slate-900 border border-slate-800 animate-pulse" />
        <div className="space-y-2">
          {Array.from({ length: 7 }).map((_, i) => (
            <div
              key={i}
              className="h-9 rounded-lg bg-slate-900/70 animate-pulse"
            />
          ))}
        </div>
      </aside>

      {/* Main Viewport Skeleton */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="h-14 md:h-16 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-[#090D16]/85 px-6 flex items-center justify-between">
          <SkeletonBlock className="h-4 w-56" />
          <div className="flex items-center gap-3">
            <SkeletonBlock className="h-8 w-24" />
            <SkeletonBlock className="h-8 w-8 rounded-full" />
            <SkeletonBlock className="h-8 w-36" />
          </div>
        </header>

        <main className="p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-2">
              <SkeletonBlock className="h-7 w-64" />
              <SkeletonBlock className="h-4 w-96 max-w-full" />
            </div>
            <SkeletonBlock className="h-10 w-40" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-[14px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 space-y-3 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <SkeletonBlock className="h-3.5 w-28" />
                  <SkeletonBlock className="h-7 w-7" />
                </div>
                <SkeletonBlock className="h-8 w-20" />
                <SkeletonBlock className="h-2 w-full" />
              </div>
            ))}
          </div>

          <div className="rounded-[14px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 space-y-3 shadow-sm">
            {Array.from({ length: 5 }).map((_, idx) => (
              <SkeletonBlock key={idx} className="h-12 w-full" />
            ))}
          </div>
        </main>
      </div>
    </div>
  );
};
