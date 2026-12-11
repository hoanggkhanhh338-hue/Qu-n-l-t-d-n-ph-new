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
          'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/60',
        icon: Flame,
      };
    case 'Lịch vệ sinh môi trường':
      return {
        badge:
          'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60',
        icon: Leaf,
      };
    case 'Quy ước tổ dân phố':
      return {
        badge:
          'bg-teal-50 text-teal-700 border-teal-200/80 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800/60',
        icon: ScrollText,
      };
    default:
      return {
        badge:
          'bg-blue-50 text-[#2563EB] border-blue-200/80 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/60',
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
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Sổ tay cư dân Tổ dân phố 5
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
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
                  ? 'bg-[#2563EB] text-white shadow-xs'
                  : 'bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm trong sổ tay cư dân..."
            className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
        </div>
      </div>

      {/* Articles Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-[14px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm p-12 text-center space-y-3">
          <BookOpen className="w-10 h-10 text-slate-400 mx-auto" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {articles.length === 0
              ? 'Chưa có bài viết trong Sổ tay cư dân'
              : 'Không tìm thấy nội dung phù hợp'}
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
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
                className="group rounded-[14px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm hover:border-[#2563EB]/50 dark:hover:border-blue-500/40 p-5 sm:p-6 flex flex-col justify-between gap-4 transition-all cursor-pointer"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${style.badge}`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {article.category}
                    </span>
                    <span className="text-xs font-mono text-slate-400 tabular-nums">
                      {formatDateTimeVN(article.updatedAt || article.createdAt)}
                    </span>
                  </div>

                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 group-hover:text-[#2563EB] dark:group-hover:text-blue-400 transition-colors">
                    {article.title}
                  </h3>

                  <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                    {article.summary || article.content}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>{article.authorName}</span>
                  <span className="font-semibold text-[#2563EB] dark:text-blue-400">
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
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400 pb-3 border-b border-slate-100 dark:border-slate-800">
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
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200">
                {readingArticle.summary}
              </div>
            )}

            <div className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-line leading-relaxed">
              {readingArticle.content}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
