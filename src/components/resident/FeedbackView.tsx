import React, { useMemo, useState } from 'react';
import {
  Check,
  Image as ImageIcon,
  Loader2,
  MessageSquarePlus,
  MessageSquareText,
  Paperclip,
  Search,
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

export const FeedbackView: React.FC<FeedbackViewProps> = ({
  user,
  household,
  feedbacks,
  onToast,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [category, setCategory] = useState<FeedbackCategory>('Hạ tầng điện/nước');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState<string | undefined>(undefined);
  const [attachmentName, setAttachmentName] = useState<string | undefined>(undefined);
  const [attachmentKb, setAttachmentKb] = useState<number>(0);
  const [processingFile, setProcessingFile] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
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

  const getStepIndex = (status: FeedbackStatus) => {
    return STEPS.findIndex((s) => s.key === status);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Phản ánh & Kiến nghị
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Gửi kiến nghị về vệ sinh, an ninh, hạ tầng và theo dõi tiến độ xử lý từng bước từ Ban điều hành.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#2563EB] hover:bg-blue-700 text-white shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <MessageSquarePlus className="w-4 h-4" />
          Gửi phản ánh mới
        </button>
      </div>

      {/* Filter & Search Bar */}
      {feedbacks.length > 0 && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-zinc-800/90 overflow-x-auto">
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
                    ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-zinc-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm phản ánh theo tiêu đề..."
              className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>
      )}

      {filteredFeedbacks.length === 0 ? (
        <div className="rounded-[14px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 ring-1 ring-slate-900/[0.03] dark:ring-white/[0.03] p-12 text-center space-y-3">
          <MessageSquareText className="w-10 h-10 text-slate-400 mx-auto" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {feedbacks.length === 0
              ? 'Chưa có phản ánh nào được gửi'
              : 'Không tìm thấy phản ánh phù hợp'}
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {feedbacks.length === 0
              ? 'Khi phát hiện sự cố hạ tầng hoặc cần kiến nghị với Tổ dân phố 5 - Phường Thiên Hương, hãy nhấn “Gửi phản ánh mới”.'
              : 'Thử điều chỉnh bộ lọc trạng thái hoặc từ khóa tìm kiếm.'}
          </p>
          {feedbacks.length === 0 && (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-[#2563EB] hover:bg-blue-700 text-white transition-colors cursor-pointer"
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
                className="rounded-[14px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 ring-1 ring-slate-900/[0.03] dark:ring-white/[0.03] p-5 sm:p-6 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-[#2563EB] dark:text-blue-400">
                        {fb.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">Gửi lúc {formatDateTimeVN(fb.createdAt)}</span>
                    </div>
                    <h3 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
                      {fb.title}
                    </h3>
                  </div>
                  <FeedbackStatusTag status={fb.status} />
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {fb.content}
                </p>

                {fb.attachmentUrl && (
                  <div>
                    {isImageAttachment ? (
                      <button
                        type="button"
                        onClick={() => setLightboxUrl(fb.attachmentUrl || null)}
                        className="group inline-flex items-center gap-3 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-zinc-950 hover:border-indigo-400 transition-colors cursor-pointer"
                      >
                        <img
                          src={fb.attachmentUrl}
                          alt={fb.attachmentName || 'Ảnh minh họa'}
                          referrerPolicy="no-referrer"
                          className="w-16 h-12 object-cover rounded-lg"
                        />
                        <span className="text-xs font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5 pr-2">
                          <ImageIcon className="w-3.5 h-3.5 text-indigo-500" />
                          {fb.attachmentName || 'Xem ảnh đính kèm'}
                        </span>
                      </button>
                    ) : (
                      <a
                        href={fb.attachmentUrl}
                        download={fb.attachmentName || 'tep_dinh_kem'}
                        className="inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-zinc-950 text-slate-700 dark:text-slate-300 hover:border-indigo-400"
                      >
                        <Paperclip className="w-3.5 h-3.5 text-indigo-500" />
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
                                    : 'bg-indigo-600 text-white'
                                  : 'bg-slate-100 dark:bg-zinc-800 text-slate-400 dark:text-zinc-500 border border-slate-200 dark:border-zinc-700'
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
                                      : 'bg-indigo-600'
                                    : 'bg-slate-200 dark:bg-zinc-800'
                                  : 'bg-transparent'
                              }`}
                            />
                          </div>
                          <div>
                            <p
                              className={`text-xs font-semibold ${
                                completed
                                  ? 'text-slate-900 dark:text-slate-100'
                                  : 'text-slate-400 dark:text-zinc-500'
                              }`}
                            >
                              {step.label}
                            </p>
                            <p className="text-[11px] text-slate-400 dark:text-zinc-500 hidden sm:block">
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
                  <div className="rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-slate-800 p-4">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                      <span className="font-semibold text-[#2563EB] dark:text-blue-400">
                        Phản hồi chính thức từ Ban điều hành Tổ dân phố 5
                      </span>
                      <span className="tabular-nums">{formatDateTimeVN(fb.updatedAt)}</span>
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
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
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Danh mục phản ánh
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as FeedbackCategory)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-950 border border-slate-300 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Tiêu đề phản ánh
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Nhập tiêu đề ngắn gọn phản ánh hoặc kiến nghị"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-950 border border-slate-300 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Nội dung chi tiết
            </label>
            <textarea
              required
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Mô tả rõ vị trí, tình trạng thực tế và kiến nghị khắc phục..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-950 border border-slate-300 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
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
                  ? 'border-indigo-500 bg-indigo-50/60 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300'
                  : 'border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 text-slate-600 dark:text-slate-300 hover:border-indigo-500'
              }`}
            >
              {processingFile ? (
                <Loader2 className="w-4 h-4 text-indigo-600 animate-spin" />
              ) : (
                <Upload className="w-4 h-4 text-[#2563EB] dark:text-blue-400" />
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
              className="px-4 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting || processingFile}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-[#2563EB] hover:bg-blue-700 text-white disabled:opacity-60 cursor-pointer"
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
