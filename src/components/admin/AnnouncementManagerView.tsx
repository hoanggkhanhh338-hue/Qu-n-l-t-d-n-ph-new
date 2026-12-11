import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Edit3,
  Loader2,
  Megaphone,
  Paperclip,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Wallet,
} from 'lucide-react';
import { Announcement, AnnouncementCategory, User } from '@/src/types/models';
import { announcementService } from '@/src/services/announcementService';
import { adminAiService } from '@/src/services/adminAiService';
import {
  formatDateTimeVN,
  prepareAttachmentForFirestore,
} from '@/src/utils/formatters';
import { Modal } from '@/src/components/ui/Modal';

export interface AnnouncementDraftPayload {
  title: string;
  category: AnnouncementCategory;
  content: string;
}

interface AnnouncementManagerViewProps {
  user: User;
  announcements: Announcement[];
  initialDraft?: AnnouncementDraftPayload | null;
  onConsumeInitialDraft?: () => void;
  onToast: (type: 'success' | 'error', message: string) => void;
}

const AI_PRESETS = [
  'Thông báo họp tổ dân phố',
  'Thông báo thu phí định kỳ',
  'Thông báo tổng vệ sinh & PCCC',
  'Thông báo lịch làm CCCD/VNeID',
];

const CATEGORIES: AnnouncementCategory[] = [
  'Khẩn cấp',
  'Lịch họp',
  'Thu phí',
  'Thông tin chung',
];

export const AnnouncementManagerView: React.FC<AnnouncementManagerViewProps> = ({
  user,
  announcements,
  initialDraft,
  onConsumeInitialDraft,
  onToast,
}) => {
  const [filterCategory, setFilterCategory] = useState<'Tất cả' | AnnouncementCategory>('Tất cả');
  const [search, setSearch] = useState('');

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

  // AI Copilot Draft States
  const [aiTopic, setAiTopic] = useState('');
  const [aiPreset, setAiPreset] = useState('');
  const [draftingAi, setDraftingAi] = useState(false);

  useEffect(() => {
    if (initialDraft) {
      setEditingItem(null);
      setTitle(initialDraft.title);
      setCategory(initialDraft.category);
      setContent(initialDraft.content);
      setAttachmentName(undefined);
      setAttachmentUrl(undefined);
      setAttachmentKb(0);
      setAiTopic('');
      setAiPreset('');
      setEditorOpen(true);
      onConsumeInitialDraft?.();
    }
  }, [initialDraft, onConsumeInitialDraft]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return announcements.filter((a) => {
      if (filterCategory !== 'Tất cả' && a.category !== filterCategory) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.content.toLowerCase().includes(q)
      );
    });
  }, [announcements, filterCategory, search]);

  const openCreate = () => {
    setEditingItem(null);
    setTitle('');
    setCategory('Thông tin chung');
    setContent('');
    setAttachmentName(undefined);
    setAttachmentUrl(undefined);
    setAttachmentKb(0);
    setAiTopic('');
    setAiPreset('');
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
    setAiTopic('');
    setAiPreset('');
    setEditorOpen(true);
  };

  const handleAiDraftAnnouncement = async (presetOverride?: string) => {
    const chosenPreset = presetOverride ?? aiPreset;
    const topicVal = aiTopic.trim();
    if (!topicVal && !chosenPreset) {
      onToast('error', 'Vui lòng nhập từ khóa/ý chính hoặc chọn một mẫu gợi ý.');
      return;
    }
    setDraftingAi(true);
    try {
      const draft = await adminAiService.draftAnnouncement({
        topic: topicVal,
        preset: chosenPreset || undefined,
      });
      setTitle(draft.title);
      setCategory(draft.category);
      setContent(draft.content);
      onToast(
        'success',
        draft.source === 'gemini'
          ? 'Gemini AI đã soạn xong thông báo chuẩn hành chính.'
          : 'Đã tạo sẵn thông báo theo mẫu hành chính chuẩn mực.'
      );
    } catch {
      onToast('error', 'Không thể soạn thảo nội dung AI lúc này.');
    } finally {
      setDraftingAi(false);
    }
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

  const renderCategoryBadge = (cat: AnnouncementCategory) => {
    switch (cat) {
      case 'Khẩn cấp':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200/80 dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/30">
            <AlertTriangle className="w-3 h-3" />
            Khẩn cấp
          </span>
        );
      case 'Lịch họp':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-[#B45309] border border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30">
            <Calendar className="w-3 h-3" />
            Lịch họp
          </span>
        );
      case 'Thu phí':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30">
            <Wallet className="w-3 h-3" />
            Thu phí
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-stone-100 text-stone-700 border border-[#E7E5E4] dark:bg-slate-800/70 dark:text-slate-300 dark:border-slate-700/80">
            <Megaphone className="w-3 h-3" />
            Thông tin chung
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-[#F8FAFC] tracking-tight">
            Quản lý Thông báo
          </h2>
          <p className="mt-1 text-sm text-stone-500 dark:text-[#94A3B8]">
            Soạn thảo, chỉnh sửa và đính kèm văn bản thông báo gửi tới toàn bộ cư dân Tổ dân phố 5 - Phường Thiên Hương.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#EF4444] dark:shadow-lg dark:shadow-red-950/50 text-white shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Đăng thông báo mới
        </button>
      </div>

      {/* Filter & Search Bar */}
      {announcements.length > 0 && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-stone-200/70 dark:bg-[#0D121C] border border-transparent dark:border-slate-800/80 overflow-x-auto w-fit max-w-full">
            {(['Tất cả', ...CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filterCategory === cat
                    ? 'bg-white dark:bg-[#131926] text-[#991B1B] dark:text-amber-400 shadow-xs'
                    : 'text-stone-600 dark:text-[#94A3B8] hover:text-stone-900 dark:hover:text-[#F8FAFC]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-stone-400 dark:text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tiêu đề, nội dung thông báo..."
              className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-white dark:bg-[#0D121C] border border-[#E7E5E4] dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
            />
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 p-12 text-center space-y-3 shadow-sm dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] dark:shadow-xl dark:shadow-black/40">
          <Megaphone className="w-10 h-10 text-stone-400 dark:text-[#64748B] mx-auto" />
          <h3 className="text-base font-semibold text-stone-900 dark:text-[#F8FAFC]">
            {announcements.length === 0
              ? 'Chưa có thông báo nào được đăng'
              : 'Không tìm thấy thông báo phù hợp'}
          </h3>
          <p className="text-sm text-stone-500 dark:text-[#94A3B8] max-w-md mx-auto">
            {announcements.length === 0
              ? 'Đăng thông báo đầu tiên để gửi lịch họp, thông tin thu phí hoặc chỉ đạo từ Phường Thiên Hương tới các hộ dân.'
              : 'Thử thay đổi bộ lọc danh mục hoặc từ khóa tìm kiếm.'}
          </p>
          {announcements.length === 0 && (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#EF4444] dark:shadow-lg dark:shadow-red-950/50 text-white transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Đăng thông báo đầu tiên
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 p-5 sm:p-6 shadow-sm dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] dark:shadow-xl dark:shadow-black/40 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-[#94A3B8]">
                    {renderCategoryBadge(item.category)}
                    <span className="tabular-nums dark:text-[#64748B]">{formatDateTimeVN(item.createdAt)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.authorName}</span>
                  </div>
                  <h3 className="text-base sm:text-lg font-semibold text-stone-900 dark:text-[#F8FAFC]">
                    {item.title}
                  </h3>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#E7E5E4] dark:border-slate-700/80 text-stone-700 dark:text-slate-300 hover:bg-[#F8F7F4] dark:hover:bg-slate-800/70 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Chỉnh sửa
                  </button>

                  {confirmDeleteId === item.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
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
                      onClick={() => setConfirmDeleteId(item.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-rose-200 dark:border-red-500/30 text-rose-600 dark:text-red-400 hover:bg-rose-50 dark:hover:bg-red-500/15 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Xóa
                    </button>
                  )}
                </div>
              </div>

              <p className="text-sm text-stone-600 dark:text-[#94A3B8] leading-relaxed whitespace-pre-line">
                {item.content}
              </p>

              {item.attachmentName && (
                <div className="pt-2 flex items-center gap-2 text-xs text-[#B91C1C] dark:text-amber-400 font-medium">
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
          {/* AI Quick Draft Toolbar */}
          <div className="rounded-xl border border-amber-200/80 dark:border-amber-500/30 bg-gradient-to-br from-[#FEF9C3]/70 via-white to-[#FFFBEB] dark:from-[#1A0D10] dark:via-[#131926] dark:to-[#1F1810] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#B91C1C] dark:text-amber-400">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Soạn nhanh bằng AI</span>
              </div>
              <span className="text-[11px] text-stone-500 dark:text-[#94A3B8]">
                Tự động điền Tiêu đề & Nội dung
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {AI_PRESETS.map((preset) => {
                const selected = aiPreset === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    disabled={draftingAi}
                    onClick={() => {
                      setAiPreset(preset);
                      void handleAiDraftAnnouncement(preset);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer disabled:opacity-60 ${
                      selected
                        ? 'bg-[#B91C1C] dark:bg-[#DC2626] text-white border-[#B91C1C] dark:border-[#DC2626]'
                        : 'bg-white dark:bg-[#0D121C] text-stone-700 dark:text-slate-300 border-[#E7E5E4] dark:border-slate-700/80 hover:border-[#B91C1C]/60 hover:text-[#B91C1C] dark:hover:border-amber-500/40 dark:hover:text-amber-400'
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                placeholder="Nhập từ khóa/ý chính (VD: họp tổ 19h30 thứ Sáu, tổng vệ sinh ngõ 3...)"
                className="flex-1 px-3 py-2 rounded-lg bg-white dark:bg-[#0D121C] border border-[#E7E5E4] dark:border-slate-700/80 text-xs text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
              />
              <button
                type="button"
                disabled={draftingAi}
                onClick={() => void handleAiDraftAnnouncement()}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-gradient-to-r from-[#B91C1C] to-[#D97706] hover:from-[#991B1B] hover:to-[#B45309] dark:from-[#DC2626] dark:to-[#D97706] text-white shadow-xs transition-all disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
              >
                {draftingAi ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                {draftingAi ? 'Đang soạn thảo...' : 'Tạo nội dung chuẩn hành chính'}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
              Tiêu đề thông báo
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Lịch tổng vệ sinh ngõ phố đón Tết Nguyên đán..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
              Danh mục / Mức độ ưu tiên
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as AnnouncementCategory)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
              Nội dung thông báo
            </label>
            <textarea
              required
              rows={6}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Nhập đầy đủ thời gian, địa điểm và lưu ý cho các hộ dân..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
              Đính kèm tệp PDF / Word / Hình ảnh (nếu có)
            </label>
            <label className="flex items-center justify-center gap-2 p-4 rounded-xl border border-dashed border-stone-300 dark:border-slate-700/80 bg-[#F8F7F4] dark:bg-[#0D121C] hover:border-[#B91C1C] dark:hover:border-amber-500/50 cursor-pointer text-sm text-stone-600 dark:text-slate-300">
              {processingFile ? (
                <Loader2 className="w-4 h-4 text-[#B91C1C] animate-spin" />
              ) : (
                <Upload className="w-4 h-4 text-[#B91C1C] dark:text-amber-400" />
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
                className="mt-1.5 text-xs text-rose-600 dark:text-red-400 hover:underline cursor-pointer"
              >
                Gỡ bỏ tệp đính kèm
              </button>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-stone-700 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800/70 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving || processingFile}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#EF4444] dark:shadow-lg dark:shadow-red-950/50 text-white disabled:opacity-60 cursor-pointer"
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
