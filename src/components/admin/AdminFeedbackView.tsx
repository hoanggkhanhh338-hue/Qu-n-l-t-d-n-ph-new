import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Loader2,
  MessageSquareText,
  Paperclip,
  Search,
  Sparkles,
} from 'lucide-react';
import { Feedback, FeedbackCategory, FeedbackStatus } from '@/src/types/models';
import { feedbackService } from '@/src/services/feedbackService';
import { adminAiService } from '@/src/services/adminAiService';
import { formatDateTimeVN } from '@/src/utils/formatters';
import { FeedbackStatusTag } from '@/src/components/ui/StatusIndicator';
import { Drawer } from '@/src/components/ui/Drawer';
import { ImageLightbox } from '@/src/components/ui/Modal';

interface AdminFeedbackViewProps {
  feedbacks: Feedback[];
  onToast: (type: 'success' | 'error', message: string) => void;
}

const PAGE_SIZE = 10;

const STEPS: { key: FeedbackStatus; label: string }[] = [
  { key: 'pending', label: 'Tiếp nhận' },
  { key: 'processing', label: 'Đang xử lý' },
  { key: 'resolved', label: 'Đã giải quyết' },
];

export const AdminFeedbackView: React.FC<AdminFeedbackViewProps> = ({
  feedbacks,
  onToast,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | FeedbackStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | FeedbackCategory>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [activeFeedback, setActiveFeedback] = useState<Feedback | null>(null);
  const [editStatus, setEditStatus] = useState<FeedbackStatus>('processing');
  const [replyText, setReplyText] = useState('');
  const [suggestingAi, setSuggestingAi] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return feedbacks.filter((item) => {
      const matchStatus = statusFilter === 'all' || item.status === statusFilter;
      const matchCategory = categoryFilter === 'all' || item.category === categoryFilter;
      if (!matchStatus || !matchCategory) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q) ||
        item.residentName.toLowerCase().includes(q) ||
        item.householdCode.toLowerCase().includes(q)
      );
    });
  }, [feedbacks, statusFilter, categoryFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  const openDetail = (fb: Feedback) => {
    setActiveFeedback(fb);
    setEditStatus(fb.status);
    setReplyText(fb.adminReply ?? '');
  };

  const handleSaveReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFeedback) return;
    setSaving(true);
    try {
      await feedbackService.updateFeedbackStatusAndReply(
        activeFeedback.id,
        editStatus,
        replyText
      );
      setActiveFeedback(null);
      onToast('success', 'Đã cập nhật trạng thái và gửi phản hồi tới cư dân.');
    } catch {
      onToast('error', 'Không thể cập nhật phản ánh. Vui lòng thử lại.');
    } finally {
      setSaving(false);
    }
  };

  const handleAiSuggestReply = async () => {
    if (!activeFeedback) return;
    setSuggestingAi(true);
    try {
      const res = await adminAiService.suggestCitizenReply({
        kind: 'feedback',
        title: activeFeedback.title,
        category: activeFeedback.category,
        content: activeFeedback.content,
        residentName: activeFeedback.residentName,
        householdCode: activeFeedback.householdCode,
        status: editStatus,
      });
      setReplyText(res.reply);
      onToast(
        'success',
        res.source === 'gemini'
          ? 'Gemini AI đã gợi ý câu trả lời chuẩn hành chính.'
          : 'Đã điền mẫu phản hồi hành chính gợi ý.'
      );
    } catch {
      onToast('error', 'Không thể tạo gợi ý phản hồi lúc này.');
    } finally {
      setSuggestingAi(false);
    }
  };

  const activeStepIdx = activeFeedback
    ? STEPS.findIndex((s) => s.key === editStatus)
    : 0;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-[#F8FAFC] tracking-tight">
          Quản lý Phản ánh & Kiến nghị
        </h2>
        <p className="mt-1 text-sm text-stone-500 dark:text-[#94A3B8]">
          Tiếp nhận, phân loại và phản hồi chính thức các kiến nghị của hộ gia đình tại Tổ dân phố 5 - Phường Thiên Hương.
        </p>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-stone-200/70 dark:bg-[#0D121C] border border-transparent dark:border-slate-800/80 overflow-x-auto w-fit max-w-full">
          {(
            [
              { id: 'all', label: 'Tất cả' },
              { id: 'pending', label: 'Chờ xử lý' },
              { id: 'processing', label: 'Đang xử lý' },
              { id: 'resolved', label: 'Đã giải quyết' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setStatusFilter(opt.id);
                setPage(1);
              }}
              className={`px-3.5 py-2 min-h-[38px] rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === opt.id
                  ? 'bg-white dark:bg-[#131926] text-[#991B1B] dark:text-amber-400 shadow-xs'
                  : 'text-stone-600 dark:text-[#94A3B8] hover:text-stone-900 dark:hover:text-[#F8FAFC]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-stone-400 dark:text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm tiêu đề, cư dân, mã hộ..."
              className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-white dark:bg-[#0D121C] border border-[#E7E5E4] dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value as 'all' | FeedbackCategory);
              setPage(1);
            }}
            className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#0D121C] border border-[#E7E5E4] dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20 w-full sm:w-56"
          >
            <option value="all">Tất cả danh mục</option>
            <option value="Vệ sinh môi trường">Vệ sinh môi trường</option>
            <option value="An ninh trật tự">An ninh trật tự</option>
            <option value="Hạ tầng điện/nước">Hạ tầng điện/nước</option>
            <option value="Khác">Khác</option>
          </select>
        </div>
      </div>

      {/* Feedback Enterprise Table */}
      <div className="rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 shadow-sm dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] dark:shadow-xl dark:shadow-black/40 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <MessageSquareText className="w-9 h-9 text-stone-400 dark:text-[#64748B] mx-auto mb-2.5" />
            <p className="text-sm text-stone-500 dark:text-[#94A3B8]">
              Không có phản ánh nào trong bộ lọc đã chọn.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Stacked Cards */}
            <div className="md:hidden divide-y divide-stone-100 dark:divide-slate-800/80">
              {paginated.map((fb) => (
                <div
                  key={fb.id}
                  onClick={() => openDetail(fb)}
                  className="p-4 space-y-2.5 active:bg-[#F8F7F4] dark:active:bg-slate-800/50 transition-colors cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-stone-900 dark:text-[#F8FAFC] line-clamp-2">
                        {fb.title}
                      </p>
                      <p className="text-xs text-stone-500 dark:text-[#94A3B8] line-clamp-2 mt-1">
                        {fb.content}
                      </p>
                    </div>
                    <div className="shrink-0">
                      <FeedbackStatusTag status={fb.status} />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                    <div className="text-stone-600 dark:text-slate-300">
                      <span className="font-medium text-stone-900 dark:text-[#F8FAFC]">
                        {fb.residentName}
                      </span>{' '}
                      <span className="font-mono text-[#B91C1C] dark:text-amber-400 tabular-nums">
                        ({fb.householdCode})
                      </span>
                      <span className="mx-1.5 text-stone-300 dark:text-slate-700">·</span>
                      <span>{fb.category}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-stone-100 dark:border-slate-800/80">
                    <span className="text-[11px] font-mono text-stone-500 dark:text-[#64748B] tabular-nums">
                      {formatDateTimeVN(fb.createdAt)}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openDetail(fb);
                      }}
                      className="px-3.5 min-h-[40px] rounded-xl text-xs font-semibold bg-red-50 text-[#B91C1C] hover:bg-red-100 dark:bg-red-500/15 dark:text-amber-400 dark:border dark:border-red-500/30 dark:hover:bg-red-500/25 cursor-pointer"
                    >
                      Chi tiết & Phản hồi
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E7E5E4] dark:border-slate-800/90 bg-[#F8F7F4] dark:bg-[#0D121C] text-xs font-medium text-stone-500 dark:text-[#94A3B8]">
                    <th className="py-3 px-4">Nội dung phản ánh</th>
                    <th className="py-3 px-4">Cư dân / Hộ</th>
                    <th className="py-3 px-4">Danh mục</th>
                    <th className="py-3 px-4">Ngày gửi</th>
                    <th className="py-3 px-4">Trạng thái</th>
                    <th className="py-3 px-4 text-right">Xử lý</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-slate-800/80 text-sm">
                  {paginated.map((fb) => (
                    <tr
                      key={fb.id}
                      onClick={() => openDetail(fb)}
                      className="hover:bg-[#F8F7F4] dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-4 max-w-md">
                        <p className="font-semibold text-stone-900 dark:text-[#F8FAFC] line-clamp-1">
                          {fb.title}
                        </p>
                        <p className="text-xs text-stone-500 dark:text-[#94A3B8] line-clamp-1 mt-0.5">
                          {fb.content}
                        </p>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <p className="font-medium text-stone-900 dark:text-[#F8FAFC]">
                          {fb.residentName}
                        </p>
                        <p className="text-xs font-mono text-[#B91C1C] dark:text-amber-400 tabular-nums">
                          {fb.householdCode}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-stone-600 dark:text-slate-300 whitespace-nowrap">
                        {fb.category}
                      </td>
                      <td className="py-3 px-4 text-xs text-stone-500 dark:text-[#64748B] tabular-nums whitespace-nowrap">
                        {formatDateTimeVN(fb.createdAt)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <FeedbackStatusTag status={fb.status} />
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openDetail(fb);
                          }}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium bg-red-50 text-[#B91C1C] hover:bg-red-100 dark:bg-red-500/15 dark:text-amber-400 dark:border dark:border-red-500/30 dark:hover:bg-red-500/25 cursor-pointer"
                        >
                          Chi tiết & Phản hồi
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="px-4 py-3 border-t border-[#E7E5E4] dark:border-slate-800/90 bg-[#F8F7F4] dark:bg-[#0D121C] flex items-center justify-between text-xs text-stone-500 dark:text-[#94A3B8]">
                <span className="tabular-nums">
                  Trang {safePage} / {totalPages} ({filtered.length} phản ánh)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border border-[#E7E5E4] dark:border-slate-700/80 bg-white dark:bg-[#131926] text-stone-700 dark:text-[#F8FAFC] hover:bg-stone-50 dark:hover:bg-slate-800/70 disabled:opacity-40 cursor-pointer"
                    aria-label="Trang trước"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border border-[#E7E5E4] dark:border-slate-700/80 bg-white dark:bg-[#131926] text-stone-700 dark:text-[#F8FAFC] hover:bg-stone-50 dark:hover:bg-slate-800/70 disabled:opacity-40 cursor-pointer"
                    aria-label="Trang sau"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Feedback Slide-over Detail Panel */}
      <Drawer
        open={Boolean(activeFeedback)}
        onClose={() => setActiveFeedback(null)}
        title={activeFeedback?.title || 'Chi tiết phản ánh'}
        subtitle={
          activeFeedback
            ? `${activeFeedback.residentName} (${activeFeedback.householdCode}) · ${activeFeedback.category} · ${formatDateTimeVN(activeFeedback.createdAt)}`
            : undefined
        }
        widthClass="max-w-xl"
      >
        {activeFeedback && (
          <form onSubmit={handleSaveReply} className="space-y-6">
            {/* Stepper Progress */}
            <div className="p-4 rounded-xl bg-[#F8F7F4] dark:bg-[#0D121C] border border-[#E7E5E4] dark:border-slate-800/80">
              <div className="grid grid-cols-3 gap-2">
                {STEPS.map((step, index) => {
                  const completed = index <= activeStepIdx;
                  return (
                    <div key={step.key} className="space-y-1.5">
                      <div
                        className={`h-1.5 rounded-full transition-colors ${
                          completed
                            ? editStatus === 'resolved'
                              ? 'bg-emerald-500'
                              : 'bg-[#B91C1C] dark:bg-red-500'
                            : 'bg-stone-200 dark:bg-[#1E293B]'
                        }`}
                      />
                      <div className="flex items-center gap-1 text-xs">
                        {completed && (
                          <CheckCircle2
                            className={`w-3.5 h-3.5 shrink-0 ${
                              editStatus === 'resolved'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-[#B91C1C] dark:text-amber-400'
                            }`}
                          />
                        )}
                        <span
                          className={
                            completed
                              ? 'font-medium text-stone-900 dark:text-[#F8FAFC]'
                              : 'text-stone-400 dark:text-[#64748B]'
                          }
                        >
                          {step.label}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#F8F7F4] dark:bg-[#0D121C] border border-[#E7E5E4] dark:border-slate-800/80 space-y-3">
              <p className="text-xs font-semibold text-stone-500 dark:text-[#64748B]">
                Nội dung kiến nghị từ cư dân
              </p>
              <p className="text-sm text-stone-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {activeFeedback.content}
              </p>

              {activeFeedback.attachmentUrl && (
                <div className="pt-2">
                  {activeFeedback.attachmentUrl.startsWith('data:image/') ||
                  activeFeedback.attachmentUrl.match(/\.(jpg|jpeg|png|webp)$/i) ? (
                    <button
                      type="button"
                      onClick={() => setLightboxUrl(activeFeedback.attachmentUrl || null)}
                      className="inline-flex items-center gap-3 p-2 rounded-lg border border-[#E7E5E4] dark:border-slate-700/80 bg-white dark:bg-[#131926] hover:border-[#B91C1C] dark:hover:border-red-500/60 cursor-pointer"
                    >
                      <img
                        src={activeFeedback.attachmentUrl}
                        alt={activeFeedback.attachmentName || 'Ảnh đính kèm'}
                        referrerPolicy="no-referrer"
                        className="w-16 h-12 object-cover rounded"
                      />
                      <span className="text-xs font-medium text-stone-700 dark:text-slate-300 flex items-center gap-1.5 pr-2">
                        <ImageIcon className="w-3.5 h-3.5 text-[#B91C1C] dark:text-amber-400" />
                        Nhấn để xem ảnh rõ nét
                      </span>
                    </button>
                  ) : (
                    <a
                      href={activeFeedback.attachmentUrl}
                      download={activeFeedback.attachmentName || 'tep_dinh_kem'}
                      className="inline-flex items-center gap-2 text-xs font-medium text-[#B91C1C] dark:text-amber-400 hover:underline"
                    >
                      <Paperclip className="w-3.5 h-3.5" />
                      {activeFeedback.attachmentName || 'Tải tệp đính kèm'}
                    </a>
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
                Cập nhật trạng thái xử lý
              </label>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as FeedbackStatus)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
              >
                <option value="pending">Chờ xử lý</option>
                <option value="processing">Đang xử lý</option>
                <option value="resolved">Đã giải quyết</option>
              </select>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <label className="block text-sm font-medium text-stone-700 dark:text-slate-300">
                  Nội dung phản hồi chính thức gửi lại cư dân
                </label>
                <button
                  type="button"
                  disabled={suggestingAi}
                  onClick={handleAiSuggestReply}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 hover:bg-amber-100 text-[#B45309] border border-amber-200/80 dark:bg-amber-500/15 dark:hover:bg-amber-500/25 dark:text-amber-400 dark:border-amber-500/30 transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {suggestingAi ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  {suggestingAi ? 'Đang gợi ý...' : 'AI Gợi ý phản hồi'}
                </button>
              </div>
              <textarea
                rows={4}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Nhập thông báo kết quả xử lý hoặc kế hoạch khắc phục của Ban quản lý..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
              />
            </div>

            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-4 border-t border-[#E7E5E4] dark:border-slate-800/80">
              <button
                type="button"
                onClick={() => setActiveFeedback(null)}
                className="px-4 min-h-[44px] rounded-xl text-sm font-medium text-stone-700 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800/70 cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 min-h-[44px] rounded-xl text-sm font-medium bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#EF4444] dark:shadow-lg dark:shadow-red-950/50 text-white disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Đang lưu...' : 'Lưu cập nhật & Gửi phản hồi'}
              </button>
            </div>
          </form>
        )}
      </Drawer>

      <ImageLightbox
        imageUrl={lightboxUrl}
        title="Ảnh minh họa phản ánh"
        onClose={() => setLightboxUrl(null)}
      />
    </div>
  );
};
