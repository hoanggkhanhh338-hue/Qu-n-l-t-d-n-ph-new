import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  FileText,
  Flame,
  Leaf,
  ScrollText,
  Search,
  User,
} from 'lucide-react';
import { HandbookArticle, HandbookCategory } from '@/src/types/models';
import { formatDateTimeVN } from '@/src/utils/formatters';
import { Modal } from '@/src/components/ui/Modal';

interface ResidentHandbookViewProps {
  articles: HandbookArticle[];
}

const CATEGORIES: Array<'Tất cả' | HandbookCategory> = [
  'Tất cả',
  'Thủ tục hành chính',
  'Quy ước tổ dân phố',
  'Lịch vệ sinh môi trường',
  'An toàn PCCC',
];

function getCategoryStyle(category: HandbookCategory) {
  switch (category) {
    case 'An toàn PCCC':
      return {
        badge:
          'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/30',
        icon: Flame,
      };
    case 'Lịch vệ sinh môi trường':
      return {
        badge:
          'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30',
        icon: Leaf,
      };
    case 'Quy ước tổ dân phố':
      return {
        badge:
          'bg-teal-50 text-teal-700 border-teal-200/80 dark:bg-teal-500/15 dark:text-teal-400 dark:border-teal-500/30',
        icon: ScrollText,
      };
    default:
      return {
        badge:
          'bg-amber-50 text-[#B45309] border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30',
        icon: FileText,
      };
  }
}

export const ResidentHandbookView: React.FC<ResidentHandbookViewProps> = ({
  articles,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'Tất cả' | HandbookCategory>(
    'Tất cả'
  );
  const [search, setSearch] = useState('');
  const [readingArticle, setReadingArticle] = useState<HandbookArticle | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return articles.filter((a) => {
      if (selectedCategory !== 'Tất cả' && a.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q) ||
        a.content.toLowerCase().includes(q)
      );
    });
  }, [articles, selectedCategory, search]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-stone-900 dark:text-[#F8FAFC]">
          Sổ tay cư dân Tổ dân phố 5
        </h2>
        <p className="mt-1 text-sm text-stone-500 dark:text-[#94A3B8]">
          Tra cứu nhanh quy ước khu dân cư, hướng dẫn thủ tục hành chính, lịch thu gom rác và khuyến cáo an toàn PCCC.
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#B91C1C] dark:bg-[#DC2626] text-white shadow-xs'
                  : 'bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 text-stone-600 dark:text-[#94A3B8] hover:bg-[#F8F7F4] dark:hover:bg-slate-800/70 dark:hover:text-[#F8FAFC]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-stone-400 dark:text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm trong sổ tay cư dân..."
            className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0D121C] border border-[#E7E5E4] dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
          />
        </div>
      </div>

      {/* Articles Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] shadow-sm dark:shadow-xl dark:shadow-black/40 p-12 text-center space-y-3">
          <BookOpen className="w-10 h-10 text-stone-400 dark:text-[#64748B] mx-auto" />
          <h3 className="text-base font-semibold text-stone-900 dark:text-[#F8FAFC]">
            {articles.length === 0
              ? 'Chưa có bài viết trong Sổ tay cư dân'
              : 'Không tìm thấy nội dung phù hợp'}
          </h3>
          <p className="text-sm text-stone-500 dark:text-[#94A3B8] max-w-md mx-auto">
            {articles.length === 0
              ? 'Ban điều hành Tổ dân phố 5 sẽ cập nhật các quy định, lịch sinh hoạt và hướng dẫn thủ tục tại đây.'
              : 'Hãy thử từ khóa khác hoặc chọn tất cả danh mục.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((article) => {
            const style = getCategoryStyle(article.category);
            const Icon = style.icon;
            return (
              <article
                key={article.id}
                onClick={() => setReadingArticle(article)}
                className="group rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] shadow-sm dark:shadow-xl dark:shadow-black/40 hover:border-[#B91C1C]/50 dark:hover:border-amber-500/40 p-5 sm:p-6 flex flex-col justify-between gap-4 transition-all cursor-pointer"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${style.badge}`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {article.category}
                    </span>
                    <span className="text-xs font-mono text-stone-400 dark:text-[#64748B] tabular-nums">
                      {formatDateTimeVN(article.updatedAt || article.createdAt)}
                    </span>
                  </div>

                  <h3 className="text-base font-semibold text-stone-900 dark:text-[#F8FAFC] group-hover:text-[#B91C1C] dark:group-hover:text-amber-400 transition-colors">
                    {article.title}
                  </h3>

                  <p className="text-sm text-stone-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                    {article.summary || article.content}
                  </p>
                </div>

                <div className="pt-3 border-t border-stone-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-stone-500 dark:text-[#94A3B8]">
                  <span>{article.authorName}</span>
                  <span className="font-semibold text-[#B91C1C] dark:text-amber-400">
                    Đọc chi tiết →
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Article Reader Modal */}
      <Modal
        open={Boolean(readingArticle)}
        onClose={() => setReadingArticle(null)}
        title={readingArticle?.title || ''}
        subtitle={readingArticle?.category}
        maxWidthClass="max-w-2xl"
      >
        {readingArticle && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-4 text-xs text-stone-500 dark:text-[#94A3B8] pb-3 border-b border-stone-100 dark:border-slate-800/80">
              <span className="inline-flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" />
                {readingArticle.authorName}
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Calendar className="w-3.5 h-3.5" />
                Cập nhật: {formatDateTimeVN(readingArticle.updatedAt || readingArticle.createdAt)}
              </span>
            </div>

            {readingArticle.summary && (
              <div className="p-3.5 rounded-xl bg-[#F8F7F4] dark:bg-[#0D121C] border border-[#E7E5E4] dark:border-slate-800/90 text-sm font-medium text-stone-700 dark:text-slate-300">
                {readingArticle.summary}
              </div>
            )}

            <div className="text-sm text-stone-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
              {readingArticle.content}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
