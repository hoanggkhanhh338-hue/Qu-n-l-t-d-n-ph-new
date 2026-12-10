import React, { useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Edit3,
  Loader2,
  Megaphone,
  Paperclip,
  Plus,
  Trash2,
  Upload,
  Wallet,
} from 'lucide-react';
import { Announcement, AnnouncementCategory, User } from '@/src/types/models';
import { announcementService } from '@/src/services/announcementService';
import {
  formatDateTimeVN,
  prepareAttachmentForFirestore,
} from '@/src/utils/formatters';
import { Modal } from '@/src/components/ui/Modal';

interface AnnouncementManagerViewProps {
  user: User;
  announcements: Announcement[];
  onToast: (type: 'success' | 'error', message: string) => void;
}

const CATEGORIES: AnnouncementCategory[] = [
  'Khẩn cấp',
  'Lịch họp',
  'Thu phí',
  'Thông tin chung',
];

export const AnnouncementManagerView: React.FC<AnnouncementManagerViewProps> = ({
  user,
  announcements,
  onToast,
}) => {
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Announcement | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<AnnouncementCategory>('Thông tin chung');
  const [content, setContent] = useState('');
  const [attachmentName, setAttachmentName] = useState<string | undefined>(undefined);
  const [attachmentUrl, setAttachmentUrl] = useState<string | undefined>(undefined);
  const [attachmentKb, setAttachmentKb] = useState<number>(0);
  const [processingFile, setProcessingFile] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const openCreate = () => {
    setEditingItem(null);
    setTitle('');
    setCategory('Thông tin chung');
    setContent('');
    setAttachmentName(undefined);
    setAttachmentUrl(undefined);
    setAttachmentKb(0);
    setEditorOpen(true);
  };

  const openEdit = (item: Announcement) => {
    setEditingItem(item);
    setTitle(item.title);
    setCategory(item.category);
    setContent(item.content);
    setAttachmentName(item.attachmentName);
    setAttachmentUrl(item.attachmentUrl);
    setAttachmentKb(0);
    setEditorOpen(true);
  };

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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingItem) {
        await announcementService.updateAnnouncement(editingItem.id, {
          title: title.trim(),
          category,
          content: content.trim(),
          attachmentName,
          attachmentUrl,
        });
        onToast('success', 'Đã cập nhật thông báo.');
      } else {
        await announcementService.createAnnouncement({
          title,
          category,
          content,
          attachmentName,
          attachmentUrl,
          authorName: `${user.fullName} · Tổ dân phố 5 - Phường Thiên Hương`,
        });
        onToast('success', 'Đã đăng thông báo mới lên bảng tin cư dân.');
      }
      setEditorOpen(false);
    } catch {
      onToast('error', 'Không thể lưu thông báo. Vui lòng thử lại.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await announcementService.deleteAnnouncement(id);
      setConfirmDeleteId(null);
      onToast('success', 'Đã xóa thông báo.');
    } catch {
      onToast('error', 'Không thể xóa thông báo.');
    }
  };

  const renderCategoryIcon = (cat: AnnouncementCategory) => {
    switch (cat) {
      case 'Khẩn cấp':
        return <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />;
      case 'Lịch họp':
        return <Calendar className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />;
      case 'Thu phí':
        return <Wallet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />;
      default:
        return <Megaphone className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            Quản lý Thông báo
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Soạn thảo, chỉnh sửa và đính kèm văn bản thông báo gửi tới toàn bộ cư dân Tổ dân phố 5 - Phường Thiên Hương.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Đăng thông báo mới
        </button>
      </div>

      {announcements.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-12 text-center space-y-3">
          <Megaphone className="w-10 h-10 text-slate-400 mx-auto" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Chưa có thông báo nào được đăng
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Đăng thông báo đầu tiên để gửi lịch họp, thông tin thu phí hoặc chỉ đạo từ Phường Thiên Hương tới các hộ dân.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
          >
            <Plus className="w-4 h-4" />
            Đăng thông báo đầu tiên
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {announcements.map((item) => (
            <div
              key={item.id}
              className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
                      {renderCategoryIcon(item.category)}
                      {item.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{formatDateTimeVN(item.createdAt)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.authorName}</span>
                  </div>
                  <h3 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {item.title}
                  </h3>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Chỉnh sửa
                  </button>

                  {confirmDeleteId === item.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-rose-600 text-white hover:bg-rose-700"
                      >
                        Xác nhận xóa
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        Hủy
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Xóa
                    </button>
                  )}
                </div>
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed whitespace-pre-line">
                {item.content}
              </p>

              {item.attachmentName && (
                <div className="pt-2 flex items-center gap-2 text-xs text-indigo-600 dark:text-indigo-400 font-medium">
                  <Paperclip className="w-3.5 h-3.5" />
                  <span>Tệp đính kèm: {item.attachmentName}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Editor Modal */}
      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editingItem ? 'Chỉnh sửa thông báo' : 'Đăng thông báo mới'}
        subtitle="Thông báo sẽ hiển thị ngay lập tức trên Bảng tin của toàn bộ cư dân."
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Tiêu đề thông báo
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Lịch tổng vệ sinh ngõ phố đón Tết Nguyên đán..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Danh mục / Mức độ ưu tiên
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as AnnouncementCategory)}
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
              Nội dung thông báo
            </label>
            <textarea
              required
              rows={6}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Nhập đầy đủ thời gian, địa điểm và lưu ý cho các hộ dân..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Đính kèm tệp PDF / Word / Hình ảnh (nếu có)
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
                  ? `${attachmentName}${attachmentKb ? ` (${attachmentKb} KB / 300 KB)` : ''}`
                  : 'Chọn tài liệu hoặc ảnh (< 300KB) từ thiết bị'}
              </span>
              <input
                type="file"
                accept=".pdf,.doc,.docx,.txt,image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
            {attachmentName && (
              <button
                type="button"
                onClick={() => {
                  setAttachmentName(undefined);
                  setAttachmentUrl(undefined);
                  setAttachmentKb(0);
                }}
                className="mt-1.5 text-xs text-rose-600 hover:underline"
              >
                Gỡ bỏ tệp đính kèm
              </button>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving || processingFile}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {editingItem ? 'Lưu thay đổi' : 'Đăng thông báo'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
