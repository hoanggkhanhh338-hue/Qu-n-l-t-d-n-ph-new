import React, { useMemo, useState } from 'react';
import {
  Image as ImageIcon,
  MessageSquareText,
  Paperclip,
} from 'lucide-react';
import { Feedback, FeedbackCategory, FeedbackStatus } from '@/src/types/models';
import { feedbackService } from '@/src/services/feedbackService';
import { formatDateTimeVN } from '@/src/utils/formatters';
import { FeedbackStatusTag } from '@/src/components/ui/StatusIndicator';
import { ImageLightbox, Modal } from '@/src/components/ui/Modal';

interface AdminFeedbackViewProps {
  feedbacks: Feedback[];
  onToast: (type: 'success' | 'error', message: string) => void;
}

export const AdminFeedbackView: React.FC<AdminFeedbackViewProps> = ({
  feedbacks,
  onToast,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | FeedbackStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | FeedbackCategory>('all');
  const [activeFeedback, setActiveFeedback] = useState<Feedback | null>(null);
  const [editStatus, setEditStatus] = useState<FeedbackStatus>('processing');
  const [replyText, setReplyText] = useState('');
  const [saving, setSaving] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return feedbacks.filter((item) => {
      const matchStatus = statusFilter === 'all' || item.status === statusFilter;
      const matchCategory = categoryFilter === 'all' || item.category === categoryFilter;
      return matchStatus && matchCategory;
    });
  }, [feedbacks, statusFilter, categoryFilter]);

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

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
          Quản lý Phản ánh & Kiến nghị
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Tiếp nhận, phân loại và phản hồi chính thức các kiến nghị của hộ gia đình tại Tổ dân phố 5 - Phường Thiên Hương.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 overflow-x-auto">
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
              onClick={() => setStatusFilter(opt.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === opt.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'all' | FeedbackCategory)}
          className="px-3.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 w-full lg:w-60"
        >
          <option value="all">Tất cả danh mục</option>
          <option value="Vệ sinh môi trường">Vệ sinh môi trường</option>
          <option value="An ninh trật tự">An ninh trật tự</option>
          <option value="Hạ tầng điện/nước">Hạ tầng điện/nước</option>
          <option value="Khác">Khác</option>
        </select>
      </div>

      {/* Feedback Table */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <MessageSquareText className="w-9 h-9 text-slate-400 mx-auto mb-2.5" />
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Không có phản ánh nào trong bộ lọc đã chọn.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4">Nội dung phản ánh</th>
                  <th className="py-3 px-4">Cư dân / Hộ</th>
                  <th className="py-3 px-4">Danh mục</th>
                  <th className="py-3 px-4">Ngày gửi</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4 text-right">Xử lý</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filtered.map((fb) => (
                  <tr
                    key={fb.id}
                    onClick={() => openDetail(fb)}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-4 max-w-md">
                      <p className="font-semibold text-slate-900 dark:text-slate-100 line-clamp-1">
                        {fb.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                        {fb.content}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <p className="font-medium text-slate-900 dark:text-slate-100">
                        {fb.residentName}
                      </p>
                      <p className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                        {fb.householdCode}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {fb.category}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                      {formatDateTimeVN(fb.createdAt)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <FeedbackStatusTag status={fb.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openDetail(fb);
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-900/60"
                      >
                        Phản hồi
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Feedback Detail & Admin Response Modal */}
      <Modal
        open={Boolean(activeFeedback)}
        onClose={() => setActiveFeedback(null)}
        title={activeFeedback?.title || 'Chi tiết phản ánh'}
        subtitle={
          activeFeedback
            ? `${activeFeedback.residentName} (${activeFeedback.householdCode}) · ${activeFeedback.category} · ${formatDateTimeVN(activeFeedback.createdAt)}`
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {activeFeedback && (
          <form onSubmit={handleSaveReply} className="space-y-5">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {activeFeedback.content}
              </p>

              {activeFeedback.attachmentUrl && (
                <div>
                  {activeFeedback.attachmentUrl.startsWith('data:image/') ||
                  activeFeedback.attachmentUrl.match(/\.(jpg|jpeg|png|webp)$/i) ? (
                    <button
                      type="button"
                      onClick={() => setLightboxUrl(activeFeedback.attachmentUrl || null)}
                      className="inline-flex items-center gap-3 p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-400"
                    >
                      <img
                        src={activeFeedback.attachmentUrl}
                        alt={activeFeedback.attachmentName || 'Ảnh đính kèm'}
                        referrerPolicy="no-referrer"
                        className="w-16 h-12 object-cover rounded"
                      />
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5 pr-2">
                        <ImageIcon className="w-3.5 h-3.5 text-indigo-500" />
                        Nhấn để xem ảnh rõ nét
                      </span>
                    </button>
                  ) : (
                    <a
                      href={activeFeedback.attachmentUrl}
                      download={activeFeedback.attachmentName || 'tep_dinh_kem'}
                      className="inline-flex items-center gap-2 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      <Paperclip className="w-3.5 h-3.5" />
                      {activeFeedback.attachmentName || 'Tải tệp đính kèm'}
                    </a>
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Trạng thái xử lý
              </label>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as FeedbackStatus)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="pending">Chờ xử lý</option>
                <option value="processing">Đang xử lý</option>
                <option value="resolved">Đã giải quyết</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Nội dung phản hồi gửi lại cư dân
              </label>
              <textarea
                rows={4}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Nhập thông báo kết quả xử lý hoặc kế hoạch khắc phục của Ban quản lý..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setActiveFeedback(null)}
                className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-60"
              >
                {saving ? 'Đang lưu...' : 'Lưu cập nhật & Gửi phản hồi'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ImageLightbox
        imageUrl={lightboxUrl}
        title="Ảnh minh họa phản ánh"
        onClose={() => setLightboxUrl(null)}
      />
    </div>
  );
};
