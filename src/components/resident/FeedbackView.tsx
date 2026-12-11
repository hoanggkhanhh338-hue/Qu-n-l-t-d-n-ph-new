import React, { useMemo, useState } from 'react';
import {
  Check,
  Image as ImageIcon,
  Loader2,
  MessageSquarePlus,
  MessageSquareText,
  Paperclip,
  Search,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  Feedback,
  FeedbackCategory,
  FeedbackStatus,
  Household,
  User,
} from '@/src/types/models';
import { feedbackService } from '@/src/services/feedbackService';
import { residentAiService } from '@/src/services/residentAiService';
import {
  formatDateTimeVN,
  prepareAttachmentForFirestore,
} from '@/src/utils/formatters';
import { FeedbackStatusTag } from '@/src/components/ui/StatusIndicator';
import { ImageLightbox, Modal } from '@/src/components/ui/Modal';

interface FeedbackViewProps {
  user: User;
  household: Household | undefined;
  feedbacks: Feedback[];
  onToast: (type: 'success' | 'error', message: string) => void;
}

const CATEGORIES: FeedbackCategory[] = [
  'Vệ sinh môi trường',
  'An ninh trật tự',
  'Hạ tầng điện/nước',
  'Khác',
];

const STEPS: { key: FeedbackStatus; label: string; hint: string }[] = [
  { key: 'pending', label: 'Đã tiếp nhận', hint: 'Chờ phân công' },
  { key: 'processing', label: 'Đang xử lý', hint: 'Ban điều hành đang kiểm tra' },
  { key: 'resolved', label: 'Đã giải quyết', hint: 'Hoàn tất & phản hồi' },
];

const QUICK_TOPICS: Array<{
  label: string;
  category: FeedbackCategory;
  topicHint: string;
}> = [
  { label: 'Hạ tầng điện/nước', category: 'Hạ tầng điện/nước', topicHint: 'Hạ tầng điện/nước' },
  { label: 'Vệ sinh môi trường', category: 'Vệ sinh môi trường', topicHint: 'Vệ sinh môi trường' },
  { label: 'An ninh trật tự', category: 'An ninh trật tự', topicHint: 'An ninh trật tự' },
  { label: 'PCCC', category: 'An ninh trật tự', topicHint: 'An toàn phòng cháy chữa cháy (PCCC)' },
];

export const FeedbackView: React.FC<FeedbackViewProps> = ({
  user,
  household,
  feedbacks,
  onToast,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [category, setCategory] = useState<FeedbackCategory>('Hạ tầng điện/nước');
  const [selectedTopicHint, setSelectedTopicHint] = useState<string>('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState<string | undefined>(undefined);
  const [attachmentName, setAttachmentName] = useState<string | undefined>(undefined);
  const [attachmentKb, setAttachmentKb] = useState<number>(0);
  const [processingFile, setProcessingFile] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [aiDrafting, setAiDrafting] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | FeedbackStatus>('all');
  const [search, setSearch] = useState('');

  const filteredFeedbacks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return feedbacks.filter((fb) => {
      const matchStatus = statusFilter === 'all' || fb.status === statusFilter;
      const matchQuery =
        !q ||
        fb.title.toLowerCase().includes(q) ||
        fb.content.toLowerCase().includes(q) ||
        fb.category.toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [feedbacks, search, statusFilter]);

  const processFile = async (file: File) => {
    setProcessingFile(true);
    try {
      const { dataUrl, byteSize } = await prepareAttachmentForFirestore(file);
      setAttachmentUrl(dataUrl);
      setAttachmentName(file.name);
      setAttachmentKb(Math.round(byteSize / 1024));
    } catch (err) {
      onToast(
        'error',
        err instanceof Error ? err.message : 'Không thể xử lý tệp đính kèm.'
      );
    } finally {
      setProcessingFile(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processFile(file);
  };

  const handleDrop = async (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await processFile(file);
  };

  const handleCreateFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!household) {
      onToast('error', 'Không xác định được mã hộ khẩu của tài khoản.');
      return;
    }

    setSubmitting(true);
    try {
      await feedbackService.createFeedback({
        householdId: household.id,
        householdCode: household.code,
        residentName: user.fullName,
        category,
        title,
        content,
        attachmentUrl,
        attachmentName,
      });

      setModalOpen(false);
      setTitle('');
      setContent('');
      setSelectedTopicHint('');
      setAttachmentUrl(undefined);
      setAttachmentName(undefined);
      setAttachmentKb(0);
      onToast('success', 'Đã gửi phản ánh tới Ban quản lý Tổ dân phố 5.');
    } catch {
      onToast('error', 'Không thể gửi phản ánh. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAiDraftFeedback = async () => {
    setAiDrafting(true);
    try {
      const keywords = [title.trim(), content.trim()].filter(Boolean).join(' - ');
      const result = await residentAiService.draftFeedback({
        category,
        topicHint: selectedTopicHint || category,
        keywords,
        residentName: user.fullName,
        householdCode: household?.code || user.householdCode || '',
        address: household?.address || user.houseNumber || 'Tổ dân phố 5 - Phường Thiên Hương',
      });
      setTitle(result.title);
      setContent(result.content);
      onToast(
        'success',
        result.source === 'gemini'
          ? 'AI đã soạn xong tiêu đề và nội dung phản ánh. Vui lòng kiểm tra trước khi gửi.'
          : 'Đã tạo nhanh mẫu phản ánh phù hợp. Vui lòng rà soát lại trước khi gửi.'
      );
    } finally {
      setAiDrafting(false);
    }
  };

  const getStepIndex = (status: FeedbackStatus) => {
    return STEPS.findIndex((s) => s.key === status);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-stone-900 dark:text-[#F8FAFC]">
            Phản ánh & Kiến nghị
          </h2>
          <p className="mt-1 text-sm text-stone-500 dark:text-[#94A3B8]">
            Gửi kiến nghị về vệ sinh, an ninh, hạ tầng và theo dõi tiến độ xử lý từng bước từ Ban điều hành.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#EF4444] text-white shadow-xs dark:shadow-lg dark:shadow-red-950/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <MessageSquarePlus className="w-4 h-4" />
          Gửi phản ánh mới
        </button>
      </div>

      {/* Filter & Search Bar */}
      {feedbacks.length > 0 && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-stone-200/70 dark:bg-[#0D121C] border border-transparent dark:border-slate-800/90 overflow-x-auto">
            {(
              [
                { id: 'all', label: `Tất cả (${feedbacks.length})` },
                { id: 'pending', label: 'Chờ xử lý' },
                { id: 'processing', label: 'Đang xử lý' },
                { id: 'resolved', label: 'Đã giải quyết' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === opt.id
                    ? 'bg-white dark:bg-[#131926] text-[#991B1B] dark:text-amber-400 shadow-xs dark:border dark:border-slate-700/80'
                    : 'text-stone-600 dark:text-[#94A3B8] hover:text-stone-900 dark:hover:text-[#F8FAFC]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-stone-400 dark:text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm phản ánh theo tiêu đề..."
              className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-white dark:bg-[#0D121C] border border-[#E7E5E4] dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
            />
          </div>
        </div>
      )}

      {filteredFeedbacks.length === 0 ? (
        <div className="rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] shadow-sm dark:shadow-xl dark:shadow-black/40 p-12 text-center space-y-3">
          <MessageSquareText className="w-10 h-10 text-stone-400 dark:text-[#64748B] mx-auto" />
          <h3 className="text-base font-semibold text-stone-900 dark:text-[#F8FAFC]">
            {feedbacks.length === 0
              ? 'Chưa có phản ánh nào được gửi'
              : 'Không tìm thấy phản ánh phù hợp'}
          </h3>
          <p className="text-sm text-stone-500 dark:text-[#94A3B8] max-w-md mx-auto">
            {feedbacks.length === 0
              ? 'Khi phát hiện sự cố hạ tầng hoặc cần kiến nghị với Tổ dân phố 5 - Phường Thiên Hương, hãy nhấn “Gửi phản ánh mới”.'
              : 'Thử điều chỉnh bộ lọc trạng thái hoặc từ khóa tìm kiếm.'}
          </p>
          {feedbacks.length === 0 && (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#EF4444] text-white transition-colors cursor-pointer"
            >
              <MessageSquarePlus className="w-4 h-4" />
              Gửi phản ánh đầu tiên
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredFeedbacks.map((fb) => {
            const activeStepIdx = getStepIndex(fb.status);
            const isImageAttachment =
              fb.attachmentUrl &&
              (fb.attachmentUrl.startsWith('data:image/') ||
                fb.attachmentUrl.match(/\.(jpg|jpeg|png|webp)$/i));

            return (
              <article
                key={fb.id}
                className="rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] shadow-sm dark:shadow-xl dark:shadow-black/40 p-5 sm:p-6 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-[#94A3B8]">
                      <span className="font-semibold text-[#B91C1C] dark:text-amber-400">
                        {fb.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">Gửi lúc {formatDateTimeVN(fb.createdAt)}</span>
                    </div>
                    <h3 className="text-base sm:text-lg font-semibold text-stone-900 dark:text-[#F8FAFC]">
                      {fb.title}
                    </h3>
                  </div>
                  <FeedbackStatusTag status={fb.status} />
                </div>

                <p className="text-sm text-stone-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {fb.content}
                </p>

                {fb.attachmentUrl && (
                  <div>
                    {isImageAttachment ? (
                      <button
                        type="button"
                        onClick={() => setLightboxUrl(fb.attachmentUrl || null)}
                        className="group inline-flex items-center gap-3 p-2.5 rounded-xl border border-[#E7E5E4] dark:border-slate-800/80 bg-[#F8F7F4] dark:bg-[#0D121C] hover:border-[#B91C1C]/60 dark:hover:border-amber-500/50 transition-colors cursor-pointer"
                      >
                        <img
                          src={fb.attachmentUrl}
                          alt={fb.attachmentName || 'Ảnh minh họa'}
                          referrerPolicy="no-referrer"
                          className="w-16 h-12 object-cover rounded-lg"
                        />
                        <span className="text-xs font-medium text-stone-700 dark:text-slate-300 flex items-center gap-1.5 pr-2">
                          <ImageIcon className="w-3.5 h-3.5 text-[#B91C1C] dark:text-amber-400" />
                          {fb.attachmentName || 'Xem ảnh đính kèm'}
                        </span>
                      </button>
                    ) : (
                      <a
                        href={fb.attachmentUrl}
                        download={fb.attachmentName || 'tep_dinh_kem'}
                        className="inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium border border-[#E7E5E4] dark:border-slate-800/80 bg-[#F8F7F4] dark:bg-[#0D121C] text-stone-700 dark:text-slate-300 hover:border-[#B91C1C]/60 dark:hover:border-amber-500/50"
                      >
                        <Paperclip className="w-3.5 h-3.5 text-[#B91C1C] dark:text-amber-400" />
                        {fb.attachmentName || 'Tải tệp đính kèm'}
                      </a>
                    )}
                  </div>
                )}

                {/* Stepper Timeline */}
                <div className="pt-2">
                  <div className="relative grid grid-cols-3 gap-3">
                    {STEPS.map((step, index) => {
                      const completed = index <= activeStepIdx;
                      const isResolved = fb.status === 'resolved';
                      const isCurrent = index === activeStepIdx;
                      return (
                        <div key={step.key} className="relative flex flex-col gap-1.5">
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 transition-colors ${
                                completed
                                  ? isResolved
                                    ? 'bg-emerald-500 text-white'
                                    : 'bg-[#B91C1C] dark:bg-red-500 text-white'
                                  : 'bg-stone-100 dark:bg-[#0D121C] text-stone-400 dark:text-[#64748B] border border-[#E7E5E4] dark:border-slate-700/80'
                              }`}
                            >
                              {completed ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <span className="font-mono text-[11px]">{index + 1}</span>
                              )}
                            </span>
                            <div
                              className={`h-0.5 flex-1 rounded-full ${
                                index < STEPS.length - 1
                                  ? index < activeStepIdx
                                    ? isResolved
                                      ? 'bg-emerald-500'
                                      : 'bg-[#B91C1C] dark:bg-red-500'
                                    : 'bg-stone-200 dark:bg-[#1E293B]'
                                  : 'bg-transparent'
                              }`}
                            />
                          </div>
                          <div>
                            <p
                              className={`text-xs font-semibold ${
                                completed
                                  ? 'text-stone-900 dark:text-[#F8FAFC]'
                                  : 'text-stone-400 dark:text-[#64748B]'
                              }`}
                            >
                              {step.label}
                            </p>
                            <p className="text-[11px] text-stone-400 dark:text-[#64748B] hidden sm:block">
                              {isCurrent && index > 0
                                ? formatDateTimeVN(fb.updatedAt)
                                : step.hint}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Official Admin Reply */}
                {fb.adminReply && (
                  <div className="rounded-xl bg-[#F8F7F4] dark:bg-[#0D121C] border border-[#E7E5E4] dark:border-slate-800/80 p-4">
                    <div className="flex items-center justify-between gap-2 text-xs text-stone-500 dark:text-[#94A3B8] mb-1.5">
                      <span className="font-semibold text-[#B91C1C] dark:text-amber-400">
                        Phản hồi chính thức từ Ban điều hành Tổ dân phố 5
                      </span>
                      <span className="tabular-nums">{formatDateTimeVN(fb.updatedAt)}</span>
                    </div>
                    <p className="text-sm text-stone-700 dark:text-slate-300 leading-relaxed">
                      {fb.adminReply}
                    </p>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Create Feedback Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Gửi phản ánh & kiến nghị mới"
        subtitle="Phản ánh sẽ được chuyển trực tiếp tới Ban quản lý Tổ dân phố 5 - Phường Thiên Hương."
      >
        <form onSubmit={handleCreateFeedback} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
              Danh mục phản ánh
            </label>
            <select
              value={category}
              onChange={(e) => {
                const next = e.target.value as FeedbackCategory;
                setCategory(next);
                setSelectedTopicHint('');
              }}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-xl bg-[#FFFBEB]/80 dark:bg-[#0D121C] border border-[#D97706]/30 dark:border-amber-500/30 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#991B1B] dark:text-amber-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#D97706] dark:text-amber-400" />
                Chọn nhanh chủ đề hoặc nhập vài từ khóa để AI viết giúp
              </span>
              <button
                type="button"
                onClick={handleAiDraftFeedback}
                disabled={aiDrafting}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-[#B91C1C] to-[#991B1B] hover:from-[#991B1B] hover:to-[#7F1D1D] dark:from-[#DC2626] dark:to-[#991B1B] text-white border border-[#D97706]/40 dark:border-amber-400/40 shadow-xs transition-all disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {aiDrafting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-200" />
                    AI đang soạn thảo...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                    AI Viết giúp nội dung
                  </>
                )}
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_TOPICS.map((topic) => {
                const active =
                  selectedTopicHint === topic.topicHint ||
                  (!selectedTopicHint && category === topic.category && topic.label !== 'PCCC');
                return (
                  <button
                    key={topic.label}
                    type="button"
                    onClick={() => {
                      setCategory(topic.category);
                      setSelectedTopicHint(topic.topicHint);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#FEF9C3] border-[#D97706] text-[#991B1B] dark:bg-amber-500/15 dark:border-amber-500/50 dark:text-amber-400'
                        : 'bg-white dark:bg-[#131926] border-[#E7E5E4] dark:border-slate-700/80 text-stone-600 dark:text-slate-300 hover:border-[#D97706]/60 dark:hover:border-amber-500/40'
                    }`}
                  >
                    {topic.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
              Tiêu đề phản ánh
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Nhập từ khóa ngắn (vd: hỏng đèn ngõ 3) hoặc tiêu đề..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
              Nội dung chi tiết
            </label>
            <textarea
              required
              rows={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Mô tả rõ vị trí, tình trạng thực tế hoặc bấm 'AI Viết giúp nội dung' ở trên..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
              Đính kèm hình ảnh / tệp minh họa (nếu có)
            </label>
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`flex items-center justify-center gap-2 p-4 rounded-xl border-2 border-dashed cursor-pointer text-sm transition-colors ${
                isDragging
                  ? 'border-[#B91C1C] bg-red-50/70 dark:bg-red-500/10 text-[#991B1B] dark:text-amber-300'
                  : 'border-stone-300 dark:border-slate-700/80 bg-[#F8F7F4] dark:bg-[#0D121C] text-stone-600 dark:text-slate-300 hover:border-[#B91C1C] dark:hover:border-red-500/60'
              }`}
            >
              {processingFile ? (
                <Loader2 className="w-4 h-4 text-[#B91C1C] dark:text-amber-400 animate-spin" />
              ) : (
                <Upload className="w-4 h-4 text-[#B91C1C] dark:text-amber-400" />
              )}
              <span>
                {processingFile
                  ? 'Đang nén tệp dưới 300KB...'
                  : attachmentName
                  ? `${attachmentName} (${attachmentKb} KB / 300 KB)`
                  : 'Kéo thả hoặc chọn ảnh/tài liệu (< 300KB)'}
              </span>
              <input
                type="file"
                accept="image/*,.pdf,.doc,.docx,.txt"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-medium text-stone-700 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800/70 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting || processingFile}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#EF4444] text-white disabled:opacity-60 cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Gửi phản ánh
            </button>
          </div>
        </form>
      </Modal>

      <ImageLightbox
        imageUrl={lightboxUrl}
        title="Hình ảnh phản ánh"
        onClose={() => setLightboxUrl(null)}
      />
    </div>
  );
};
