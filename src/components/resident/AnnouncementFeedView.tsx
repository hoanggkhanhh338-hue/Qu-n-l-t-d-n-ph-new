import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  Download,
  FileText,
  Megaphone,
  Paperclip,
  Pin,
  Search,
  Wallet,
} from 'lucide-react';
import { Announcement, AnnouncementCategory } from '@/src/types/models';
import { downloadAttachment, formatDateTimeVN } from '@/src/utils/formatters';
import { Modal } from '@/src/components/ui/Modal';

interface AnnouncementFeedViewProps {
  announcements: Announcement[];
}

const FILTER_OPTIONS: ('Tất cả' | AnnouncementCategory)[] = [
  'Tất cả',
  'Khẩn cấp',
  'Lịch họp',
  'Thu phí',
  'Thông tin chung',
];

export const AnnouncementFeedView: React.FC<AnnouncementFeedViewProps> = ({
  announcements,
}) => {
  const [filter, setFilter] = useState<'Tất cả' | AnnouncementCategory>('Tất cả');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Announcement | null>(null);

  const urgentAnnouncements = useMemo(
    () => announcements.filter((a) => a.category === 'Khẩn cấp'),
    [announcements]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return announcements.filter((item) => {
      const matchCategory = filter === 'Tất cả' || item.category === filter;
      const matchSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q);
      return matchCategory && matchSearch;
    });
  }, [announcements, filter, search]);

  const showPinnedUrgent =
    urgentAnnouncements.length > 0 &&
    !search.trim() &&
    (filter === 'Tất cả' || filter === 'Khẩn cấp');

  const regularFeed = useMemo(() => {
    if (!showPinnedUrgent) return filtered;
    const pinnedIds = new Set(urgentAnnouncements.map((u) => u.id));
    return filtered.filter((item) => !pinnedIds.has(item.id));
  }, [filtered, showPinnedUrgent, urgentAnnouncements]);

  const renderCategoryBadge = (category: AnnouncementCategory) => {
    switch (category) {
      case 'Khẩn cấp':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200/80 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/60">
            <AlertTriangle className="w-3.5 h-3.5" />
            Khẩn cấp
          </span>
        );
      case 'Lịch họp':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/60">
            <Calendar className="w-3.5 h-3.5" />
            Lịch họp
          </span>
        );
      case 'Thu phí':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60">
            <Wallet className="w-3.5 h-3.5" />
            Thu phí
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200/80 dark:bg-zinc-800 dark:text-slate-300 dark:border-zinc-700">
            <Megaphone className="w-3.5 h-3.5" />
            Thông tin chung
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Bảng tin Thông báo
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Thông báo chính thức, giấy mời họp và văn bản hành chính từ Ban điều hành Tổ dân phố 5 - Phường Thiên Hương.
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-zinc-800/90 overflow-x-auto">
          {FILTER_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setFilter(option)}
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                filter === option
                  ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-zinc-200'
              }`}
            >
              {option}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm kiếm thông báo..."
            className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* Pinned Urgent Spotlight Section */}
      {showPinnedUrgent && (
        <section aria-label="Thông báo khẩn cấp được ghim" className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-rose-600 dark:text-rose-400">
            <Pin className="w-3.5 h-3.5" />
            <span>Thông báo khẩn cấp được ghim đầu bảng tin</span>
          </div>
          <div className="grid grid-cols-1 gap-3">
            {urgentAnnouncements.map((item) => (
              <article
                key={item.id}
                onClick={() => setSelected(item)}
                className="rounded-[14px] bg-gradient-to-r from-rose-50/90 via-white to-white dark:from-rose-950/35 dark:via-zinc-900 dark:to-zinc-900 border border-rose-300/80 dark:border-rose-800/70 p-5 sm:p-6 hover:border-rose-400 dark:hover:border-rose-700 transition-colors cursor-pointer"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    {renderCategoryBadge(item.category)}
                    <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {formatDateTimeVN(item.createdAt)}
                    </span>
                  </div>
                  {item.attachmentName && (
                    <span className="inline-flex items-center gap-1 text-xs text-rose-700 dark:text-rose-300 font-medium">
                      <Paperclip className="w-3.5 h-3.5" />
                      Có tệp đính kèm
                    </span>
                  )}
                </div>

                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 leading-snug">
                  {item.title}
                </h3>

                <p className="mt-2 text-sm text-slate-700 dark:text-slate-300 line-clamp-2 leading-relaxed">
                  {item.content}
                </p>

                <div className="mt-4 pt-3 border-t border-rose-200/70 dark:border-rose-900/40 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>{item.authorName}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-rose-700 dark:text-rose-400">
                    Đọc chi tiết <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Regular Newsfeed */}
      {filtered.length === 0 ? (
        <div className="rounded-[14px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-12 text-center space-y-2">
          <FileText className="w-10 h-10 text-slate-400 mx-auto" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {announcements.length === 0
              ? 'Chưa có thông báo nào được ban hành'
              : 'Không tìm thấy thông báo phù hợp'}
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {announcements.length === 0
              ? 'Các thông báo chính thức từ Ban quản lý Tổ dân phố 5 - Phường Thiên Hương sẽ hiển thị tại đây.'
              : 'Thử thay đổi bộ lọc danh mục hoặc từ khóa tìm kiếm.'}
          </p>
        </div>
      ) : regularFeed.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {regularFeed.map((item) => (
            <article
              key={item.id}
              onClick={() => setSelected(item)}
              className="rounded-[14px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 ring-1 ring-slate-900/[0.03] dark:ring-white/[0.03] p-5 flex flex-col justify-between gap-4 hover:border-indigo-400 dark:hover:border-indigo-600 transition-colors cursor-pointer"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  {renderCategoryBadge(item.category)}
                  <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {formatDateTimeVN(item.createdAt)}
                  </span>
                </div>

                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                  {item.title}
                </h3>

                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 line-clamp-3 leading-relaxed">
                  {item.content}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="truncate">{item.authorName}</span>
                  {item.attachmentName && (
                    <span className="inline-flex items-center gap-1 text-[#2563EB] dark:text-blue-400 font-medium shrink-0">
                      <Paperclip className="w-3.5 h-3.5" />
                      Tệp
                    </span>
                  )}
                </div>
                <span className="inline-flex items-center gap-1 font-semibold text-[#2563EB] dark:text-blue-400 shrink-0">
                  Xem chi tiết <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </article>
          ))}
        </div>
      ) : null}

      {/* Detail Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.title || ''}
        subtitle={
          selected
            ? `${selected.category} · ${selected.authorName} · ${formatDateTimeVN(selected.createdAt)}`
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {selected && (
          <div className="space-y-5">
            <div className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
              {selected.content}
            </div>

            {selected.attachmentName && selected.attachmentUrl && (
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Paperclip className="w-4 h-4 text-slate-400 shrink-0" />
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-300 truncate">
                    {selected.attachmentName}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    downloadAttachment(
                      selected.attachmentUrl,
                      selected.attachmentName || 'tai_lieu'
                    )
                  }
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-[#2563EB] hover:bg-blue-700 text-white whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Tải xuống tệp đính kèm
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
