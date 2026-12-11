import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Edit3,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  HandbookArticle,
  HandbookCategory,
  User,
} from '@/src/types/models';
import { handbookService } from '@/src/services/handbookService';
import { formatDateTimeVN } from '@/src/utils/formatters';
import { Modal } from '@/src/components/ui/Modal';

interface AdminHandbookViewProps {
  user: User;
  articles: HandbookArticle[];
  onToast: (type: 'success' | 'error', message: string) => void;
}

const CATEGORIES: HandbookCategory[] = [
  'Thủ tục hành chính',
  'Quy ước tổ dân phố',
  'Lịch vệ sinh môi trường',
  'An toàn PCCC',
];

export const AdminHandbookView: React.FC<AdminHandbookViewProps> = ({
  user,
  articles,
  onToast,
}) => {
  const [filterCat, setFilterCat] = useState<'Tất cả' | HandbookCategory>('Tất cả');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<HandbookArticle | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<HandbookCategory>('Thủ tục hành chính');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return articles.filter((a) => {
      if (filterCat !== 'Tất cả' && a.category !== filterCat) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q) ||
        a.content.toLowerCase().includes(q)
      );
    });
  }, [articles, filterCat, search]);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setCategory('Thủ tục hành chính');
    setSummary('');
    setContent('');
    setModalOpen(true);
  };

  const openEdit = (article: HandbookArticle) => {
    setEditing(article);
    setTitle(article.title);
    setCategory(article.category);
    setSummary(article.summary);
    setContent(article.content);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await handbookService.updateArticle(editing.id, {
          title,
          category,
          summary,
          content,
        });
        onToast('success', 'Đã cập nhật bài viết Sổ tay cư dân.');
      } else {
        await handbookService.createArticle({
          title,
          category,
          summary,
          content,
          authorName: `${user.fullName} · Tổ dân phố 5`,
        });
        onToast('success', 'Đã thêm bài viết mới vào Sổ tay cư dân.');
      }
      setModalOpen(false);
    } catch {
      onToast('error', 'Không thể lưu bài viết Sổ tay cư dân.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await handbookService.deleteArticle(id);
      setConfirmDeleteId(null);
      onToast('success', 'Đã xóa bài viết khỏi Sổ tay cư dân.');
    } catch {
      onToast('error', 'Không thể xóa bài viết.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-stone-900 dark:text-[#F8FAFC]">
            Quản lý Sổ tay cư dân
          </h2>
          <p className="mt-1 text-sm text-stone-500 dark:text-[#94A3B8]">
            Biên tập quy ước khu dân cư, hướng dẫn thủ tục hành chính, lịch vệ sinh và khuyến cáo an toàn PCCC.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#EF4444] dark:shadow-lg dark:shadow-red-950/50 text-white shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Thêm bài viết sổ tay
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['Tất cả', ...CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCat(cat)}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                filterCat === cat
                  ? 'bg-[#B91C1C] dark:bg-[#DC2626] text-white shadow-xs dark:shadow-red-950/50'
                  : 'bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 text-stone-600 dark:text-slate-300 hover:bg-[#F8F7F4] dark:hover:bg-slate-800/70'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-stone-400 dark:text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm bài viết sổ tay..."
            className="w-full pl-10 pr-3.5 py-2 rounded-xl bg-white dark:bg-[#0D121C] border border-[#E7E5E4] dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
          />
        </div>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 shadow-sm dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] dark:shadow-xl dark:shadow-black/40 p-12 text-center space-y-3">
          <BookOpen className="w-10 h-10 text-stone-400 dark:text-[#64748B] mx-auto" />
          <h3 className="text-base font-semibold text-stone-900 dark:text-[#F8FAFC]">
            {articles.length === 0
              ? 'Chưa có bài viết Sổ tay cư dân nào'
              : 'Không tìm thấy bài viết phù hợp'}
          </h3>
          <p className="text-sm text-stone-500 dark:text-[#94A3B8] max-w-md mx-auto">
            Hãy thêm hướng dẫn thủ tục, lịch vệ sinh hoặc quy định an toàn PCCC để cư dân tra cứu dễ dàng.
          </p>
          {articles.length === 0 && (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#EF4444] dark:shadow-lg dark:shadow-red-950/50 text-white cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Thêm bài viết đầu tiên
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((article) => (
            <article
              key={article.id}
              className="rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 shadow-sm dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] dark:shadow-xl dark:shadow-black/40 p-5 sm:p-6 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="px-2.5 py-0.5 rounded-full font-medium bg-amber-50 text-[#B45309] border border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30">
                      {article.category}
                    </span>
                    <span className="font-mono text-stone-400 dark:text-[#64748B] tabular-nums">
                      {formatDateTimeVN(article.updatedAt || article.createdAt)}
                    </span>
                    <span className="text-stone-400 dark:text-[#64748B]">·</span>
                    <span className="text-stone-500 dark:text-[#94A3B8]">
                      {article.authorName}
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-semibold text-stone-900 dark:text-[#F8FAFC]">
                    {article.title}
                  </h3>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(article)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#E7E5E4] dark:border-slate-700/80 text-stone-700 dark:text-slate-300 hover:bg-[#F8F7F4] dark:hover:bg-slate-800/70 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Sửa
                  </button>
                  {confirmDeleteId === article.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDelete(article.id)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[#DC2626] text-white hover:bg-rose-700 cursor-pointer"
                      >
                        Xác nhận xóa
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-stone-500 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800/70 cursor-pointer"
                      >
                        Hủy
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(article.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-rose-200 dark:border-red-500/30 text-rose-600 dark:text-red-400 hover:bg-rose-50 dark:hover:bg-red-500/15 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Xóa
                    </button>
                  )}
                </div>
              </div>

              {article.summary && (
                <p className="text-sm font-medium text-stone-700 dark:text-slate-300">
                  {article.summary}
                </p>
              )}
              <p className="text-sm text-stone-600 dark:text-[#94A3B8] line-clamp-3 whitespace-pre-line">
                {article.content}
              </p>
            </article>
          ))}
        </div>
      )}

      {/* Editor Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Chỉnh sửa bài viết Sổ tay' : 'Thêm bài viết Sổ tay cư dân'}
        subtitle="Nội dung sẽ đồng bộ tức thì tới mục Sổ tay cư dân của toàn bộ hộ gia đình."
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
              Tiêu đề bài viết
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Hướng dẫn kiểm tra an toàn bình chữa cháy gia đình..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
              Chuyên mục
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as HandbookCategory)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
              Tóm tắt ngắn
            </label>
            <input
              type="text"
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Tóm tắt ngắn gọn 1–2 câu nội dung chính..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
              Nội dung chi tiết
            </label>
            <textarea
              rows={7}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Nhập hướng dẫn từng bước, thời gian, địa điểm hoặc quy định chi tiết..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-medium text-stone-700 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800/70 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#EF4444] dark:shadow-lg dark:shadow-red-950/50 text-white disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Đang lưu...' : editing ? 'Lưu thay đổi' : 'Đăng bài viết'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
