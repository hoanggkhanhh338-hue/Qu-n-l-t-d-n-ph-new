import React, { useState } from 'react';
import {
  CheckCircle2,
  Image as ImageIcon,
  Loader2,
  MessageSquarePlus,
  MessageSquareText,
  Paperclip,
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

const STEPS: { key: FeedbackStatus; label: string }[] = [
  { key: 'pending', label: 'Chờ xử lý' },
  { key: 'processing', label: 'Đang xử lý' },
  { key: 'resolved', label: 'Đã giải quyết' },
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
  const [submitting, setSubmitting] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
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
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            Phản ánh & Kiến nghị
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Gửi kiến nghị về vệ sinh, an ninh, hạ tầng và theo dõi tiến độ giải quyết từ Ban quản lý.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap shrink-0"
        >
          <MessageSquarePlus className="w-4 h-4" />
          Gửi phản ánh mới
        </button>
      </div>

      {feedbacks.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-12 text-center space-y-3">
          <MessageSquareText className="w-10 h-10 text-slate-400 mx-auto" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Chưa có phản ánh nào được gửi
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Khi phát hiện sự cố hạ tầng hoặc cần kiến nghị với Tổ dân phố 5 - Phường Thiên Hương, hãy nhấn “Gửi phản ánh mới”.
          </p>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
          >
            <MessageSquarePlus className="w-4 h-4" />
            Gửi phản ánh đầu tiên
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {feedbacks.map((fb) => {
            const activeStepIdx = getStepIndex(fb.status);
            const isImageAttachment =
              fb.attachmentUrl &&
              (fb.attachmentUrl.startsWith('data:image/') ||
                fb.attachmentUrl.match(/\.(jpg|jpeg|png|webp)$/i));

            return (
              <div
                key={fb.id}
                className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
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
                        className="group inline-flex items-center gap-3 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-indigo-400 transition-colors"
                      >
                        <img
                          src={fb.attachmentUrl}
                          alt={fb.attachmentName || 'Ảnh minh họa'}
                          referrerPolicy="no-referrer"
                          className="w-16 h-12 object-cover rounded"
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
                        className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:border-indigo-400"
                      >
                        <Paperclip className="w-3.5 h-3.5 text-indigo-500" />
                        {fb.attachmentName || 'Tải tệp đính kèm'}
                      </a>
                    )}
                  </div>
                )}

                {/* 3-Step Progress Tracker */}
                <div className="pt-2">
                  <div className="grid grid-cols-3 gap-2">
                    {STEPS.map((step, index) => {
                      const completed = index <= activeStepIdx;
                      return (
                        <div key={step.key} className="space-y-1.5">
                          <div
                            className={`h-1.5 rounded-full transition-colors ${
                              completed
                                ? fb.status === 'resolved'
                                  ? 'bg-emerald-500'
                                  : 'bg-indigo-600 dark:bg-indigo-500'
                                : 'bg-slate-200 dark:bg-slate-800'
                            }`}
                          />
                          <div className="flex items-center gap-1 text-xs">
                            {completed && (
                              <CheckCircle2
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  fb.status === 'resolved'
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-indigo-600 dark:text-indigo-400'
                                }`}
                              />
                            )}
                            <span
                              className={
                                completed
                                  ? 'font-medium text-slate-900 dark:text-slate-100'
                                  : 'text-slate-400 dark:text-slate-500'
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

                {/* Official Admin Reply */}
                {fb.adminReply && (
                  <div className="rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                      <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                        Phản hồi chính thức từ Ban quản lý Tổ dân phố 5
                      </span>
                      <span className="tabular-nums">{formatDateTimeVN(fb.updatedAt)}</span>
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {fb.adminReply}
                    </p>
                  </div>
                )}
              </div>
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
              className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
              className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
              className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Đính kèm hình ảnh / tệp minh họa (nếu có)
            </label>
            <label className="flex items-center justify-center gap-2 p-4 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-indigo-500 cursor-pointer text-sm text-slate-600 dark:text-slate-300">
              {processingFile ? (
                <Loader2 className="w-4 h-4 text-indigo-600 animate-spin" />
              ) : (
                <Upload className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              )}
              <span>
                {processingFile
                  ? 'Đang nén tệp dưới 300KB...'
                  : attachmentName
                  ? `${attachmentName} (${attachmentKb} KB / 300 KB)`
                  : 'Chọn ảnh hoặc tài liệu (< 300KB) từ thiết bị'}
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
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting || processingFile}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-60"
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
