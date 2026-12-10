import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Download,
  FileText,
  Megaphone,
  Paperclip,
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

  const filtered = useMemo(() => {
    return announcements.filter((item) => {
      const matchCategory = filter === 'Tất cả' || item.category === filter;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q);
      return matchCategory && matchSearch;
    });
  }, [announcements, filter, search]);

  const renderCategoryBadge = (category: AnnouncementCategory) => {
    switch (category) {
      case 'Khẩn cấp':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
            <AlertTriangle className="w-3.5 h-3.5" />
            Khẩn cấp
          </span>
        );
      case 'Lịch họp':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            <Calendar className="w-3.5 h-3.5" />
            Lịch họp
          </span>
        );
      case 'Thu phí':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            <Wallet className="w-3.5 h-3.5" />
            Thu phí
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400">
            <Megaphone className="w-3.5 h-3.5" />
            Thông tin chung
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
          Bảng tin Thông báo
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Thông báo chính thức, giấy mời họp và thông tin hành chính từ Ban quản lý Tổ dân phố 5 - Phường Thiên Hương.
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 overflow-x-auto">
          {FILTER_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setFilter(option)}
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                filter === option
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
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
            className="w-full pl-9 pr-3.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* Newsfeed List */}
      {filtered.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-12 text-center space-y-2">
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
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => (
            <article
              key={item.id}
              onClick={() => setSelected(item)}
              className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 hover:border-indigo-400 dark:hover:border-indigo-600 transition-colors cursor-pointer"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  {renderCategoryBadge(item.category)}
                  <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {formatDateTimeVN(item.createdAt)}
                  </span>
                </div>
                {item.attachmentName && (
                  <span className="inline-flex items-center gap-1 text-xs text-indigo-600 dark:text-indigo-400 font-medium">
                    <Paperclip className="w-3.5 h-3.5" />
                    Có tệp đính kèm
                  </span>
                )}
              </div>

              <h3 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                {item.title}
              </h3>

              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                {item.content}
              </p>

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>{item.authorName}</span>
                <span className="font-medium text-indigo-600 dark:text-indigo-400">
                  Xem chi tiết
                </span>
              </div>
            </article>
          ))}
        </div>
      )}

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
                    downloadAttachment(selected.attachmentUrl, selected.attachmentName || 'tai_lieu')
                  }
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white whitespace-nowrap shrink-0"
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
