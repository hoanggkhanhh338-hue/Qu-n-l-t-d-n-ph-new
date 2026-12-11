import React, { useState } from 'react';
import {
  AlertTriangle,
  Copy,
  Flame,
  HeartPulse,
  Image as ImageIcon,
  Loader2,
  PhoneCall,
  Send,
  ShieldAlert,
  Siren,
  Sparkles,
  Upload,
  Zap,
} from 'lucide-react';
import {
  EmergencyAlert,
  EmergencyCategory,
  HotlineCategory,
  HotlineContact,
  Household,
  User,
} from '@/src/types/models';
import { emergencyService } from '@/src/services/emergencyService';
import { residentAiService } from '@/src/services/residentAiService';
import {
  formatDateTimeVN,
  prepareAttachmentForFirestore,
} from '@/src/utils/formatters';
import { ImageLightbox } from '@/src/components/ui/Modal';
import { EmergencyStatusTag } from '@/src/components/ui/StatusIndicator';

interface ResidentEmergencyViewProps {
  user: User;
  household: Household | undefined;
  alerts: EmergencyAlert[];
  hotlines: HotlineContact[];
  onToast: (type: 'success' | 'error', message: string) => void;
}

const EMERGENCY_CATEGORIES: Array<{
  value: EmergencyCategory;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { value: 'Cháy nổ / PCCC', label: 'Cháy nổ / PCCC', icon: Flame },
  { value: 'An ninh trật tự', label: 'An ninh trật tự', icon: ShieldAlert },
  {
    value: 'Sự cố điện / nước nghiêm trọng',
    label: 'Sự cố điện / nước nghiêm trọng',
    icon: Zap,
  },
  { value: 'Y tế khẩn cấp', label: 'Y tế khẩn cấp', icon: HeartPulse },
];

function getHotlineBadgeStyle(category: HotlineCategory): string {
  switch (category) {
    case 'PCCC':
      return 'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/30';
    case 'Công an':
      return 'bg-blue-50 text-blue-700 border-blue-200/80 dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-500/30';
    case 'Y tế':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30';
    case 'Điện / Nước':
      return 'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30';
    default:
      return 'bg-teal-50 text-teal-700 border-teal-200/80 dark:bg-teal-500/15 dark:text-teal-400 dark:border-teal-500/30';
  }
}

export const ResidentEmergencyView: React.FC<ResidentEmergencyViewProps> = ({
  user,
  household,
  alerts,
  hotlines,
  onToast,
}) => {
  const [category, setCategory] = useState<EmergencyCategory>('Cháy nổ / PCCC');
  const [description, setDescription] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [processingFile, setProcessingFile] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [aiDrafting, setAiDrafting] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProcessingFile(true);
    try {
      const { dataUrl } = await prepareAttachmentForFirestore(file);
      setAttachmentUrl(dataUrl);
      setAttachmentName(file.name);
    } catch (err) {
      onToast(
        'error',
        err instanceof Error ? err.message : 'Không thể xử lý ảnh hiện trường.'
      );
    } finally {
      setProcessingFile(false);
      e.target.value = '';
    }
  };

  const handleDispatchSos = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) {
      onToast('error', 'Vui lòng mô tả ngắn gọn sự cố khẩn cấp đang xảy ra.');
      return;
    }

    setSubmitting(true);
    try {
      await emergencyService.createEmergencyAlert({
        userId: user.id,
        householdId: household?.id || user.householdCode || user.id,
        householdCode: household?.code || user.householdCode || 'TDP5',
        residentName: user.fullName,
        phone: user.phone || household?.phone || '',
        address:
          household?.address ||
          user.houseNumber ||
          'Tổ dân phố 5 - Phường Thiên Hương',
        category,
        description,
        attachmentUrl: attachmentUrl || undefined,
        attachmentName: attachmentName || undefined,
      });
      setDescription('');
      setAttachmentUrl('');
      setAttachmentName('');
      onToast(
        'success',
        'Đã phát tín hiệu khẩn cấp SOS trực tiếp tới Ban điều hành Tổ dân phố 5!'
      );
    } catch {
      onToast('error', 'Không thể gửi báo động khẩn cấp. Vui lòng gọi trực tiếp đường dây nóng!');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAiDraftEmergency = async () => {
    setAiDrafting(true);
    try {
      const result = await residentAiService.draftEmergencyAlert({
        category,
        notes: description.trim(),
        residentName: user.fullName,
        phone: user.phone || household?.phone || '',
        householdCode: household?.code || user.householdCode || 'TDP5',
        address:
          household?.address ||
          user.houseNumber ||
          'Tổ dân phố 5 - Phường Thiên Hương',
      });
      setDescription(result.message);
      onToast(
        'success',
        result.source === 'gemini'
          ? 'AI đã tổng hợp xong tin báo khẩn cấp. Hãy kiểm tra nhanh và nhấn Gửi!'
          : 'Đã tạo nhanh tin báo khẩn cấp kèm đầy đủ thông tin hộ gia đình.'
      );
    } finally {
      setAiDrafting(false);
    }
  };

  const handleCopyPhone = async (phone: string) => {
    try {
      await navigator.clipboard.writeText(phone);
      onToast('success', `Đã sao chép số điện thoại ${phone}.`);
    } catch {
      onToast('error', 'Không thể sao chép số điện thoại.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-rose-50 dark:bg-red-500/15 border border-rose-200 dark:border-red-500/30 text-xs font-semibold text-[#DC2626] dark:text-red-400 mb-2">
          <Siren className="w-3.5 h-3.5 animate-pulse" />
          Kênh phản ứng nhanh Tổ dân phố 5
        </div>
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-stone-900 dark:text-[#F8FAFC]">
          Khẩn cấp SOS & Đường dây nóng
        </h2>
        <p className="mt-1 text-sm text-stone-500 dark:text-[#94A3B8]">
          Gửi tín hiệu báo động tức thì tới Ban điều hành khi phát hiện sự cố nguy hiểm hoặc liên hệ nhanh lực lượng chức năng.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* SOS Dispatch Form */}
        <section className="xl:col-span-7 rounded-[14px] bg-white dark:bg-[#131926] border-2 border-rose-200 dark:border-red-500/40 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] shadow-sm dark:shadow-xl dark:shadow-black/40 overflow-hidden">
          <div className="bg-gradient-to-r from-[#DC2626] to-rose-700 dark:from-[#991B1B] dark:to-[#7F1D1D] px-6 py-4 text-white flex items-center justify-between gap-3 border-b border-transparent dark:border-red-500/30">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold">Phát tín hiệu Báo động Khẩn cấp (SOS)</h3>
                <p className="text-xs text-rose-100">
                  Cảnh báo sẽ hiển thị nổi bật ngay lập tức trên bảng điều hành Quản trị viên
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleDispatchSos} className="p-4 sm:p-6 space-y-5">
            {/* Auto-populated household location */}
            <div className="rounded-xl bg-rose-50/60 dark:bg-red-500/10 border border-rose-200/80 dark:border-red-500/30 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <p className="text-stone-500 dark:text-[#94A3B8]">Người báo</p>
                <p className="mt-0.5 font-semibold text-stone-900 dark:text-[#F8FAFC]">
                  {user.fullName}
                </p>
              </div>
              <div>
                <p className="text-stone-500 dark:text-[#94A3B8]">Mã hộ & SĐT</p>
                <p className="mt-0.5 font-mono font-semibold text-stone-900 dark:text-[#F8FAFC] tabular-nums">
                  {household?.code || user.householdCode || '—'} ·{' '}
                  {user.phone || household?.phone || '—'}
                </p>
              </div>
              <div>
                <p className="text-stone-500 dark:text-[#94A3B8]">Vị trí / Địa chỉ</p>
                <p className="mt-0.5 font-medium text-stone-900 dark:text-[#F8FAFC]">
                  {household?.address || user.houseNumber || 'Tổ dân phố 5'}
                </p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-stone-800 dark:text-slate-200 mb-2">
                Chọn loại tình huống khẩn cấp
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {EMERGENCY_CATEGORIES.map((item) => {
                  const Icon = item.icon;
                  const active = category === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setCategory(item.value)}
                      className={`flex items-center gap-2.5 px-3.5 min-h-[44px] rounded-xl border text-left text-sm font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-rose-50 dark:bg-red-500/15 border-[#DC2626] dark:border-red-500/60 text-[#DC2626] dark:text-red-400'
                          : 'bg-white dark:bg-[#0D121C] border-[#E7E5E4] dark:border-slate-800/80 text-stone-700 dark:text-slate-300 hover:bg-[#F8F7F4] dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <label className="text-sm font-semibold text-stone-800 dark:text-slate-200">
                  Mô tả vị trí chính xác & mức độ khẩn cấp
                </label>
                <button
                  type="button"
                  onClick={handleAiDraftEmergency}
                  disabled={aiDrafting}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-[#B91C1C] to-[#991B1B] hover:from-[#991B1B] hover:to-[#7F1D1D] dark:from-[#DC2626] dark:to-[#991B1B] text-white border border-[#D97706]/50 dark:border-amber-400/40 shadow-xs transition-all disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {aiDrafting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-200" />
                      Đang tạo tin báo...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                      AI Tạo tin báo khẩn
                    </>
                  )}
                </button>
              </div>
              <textarea
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ví dụ: Có khói bốc lên tại tủ điện ngõ số..., hoặc bấm 'AI Tạo tin báo khẩn' để tổng hợp tự động!"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#DC2626] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
                Ảnh hiện trường (tùy chọn, tự động nén &lt; 300KB)
              </label>
              <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-stone-300 dark:border-slate-700/80 dark:bg-[#0D121C] hover:border-[#DC2626] dark:hover:border-red-500/60 cursor-pointer text-sm text-stone-600 dark:text-slate-300 transition-colors">
                <Upload className="w-4 h-4 text-[#DC2626] dark:text-red-400" />
                <span>
                  {processingFile
                    ? 'Đang nén ảnh...'
                    : attachmentName
                    ? `Đã đính kèm: ${attachmentName}`
                    : 'Chụp hoặc tải lên ảnh hiện trường'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handlePhotoChange}
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting || processingFile}
              className="w-full min-h-[48px] py-3 px-5 rounded-xl text-sm font-bold bg-[#DC2626] hover:bg-rose-700 dark:hover:bg-red-500 text-white shadow-sm dark:shadow-lg dark:shadow-red-950/50 flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Đang phát tín hiệu SOS...' : 'GỬI BÁO ĐỘNG KHẨN CẤP NGAY'}
            </button>
          </form>
        </section>

        {/* Hotlines Directory */}
        <section className="xl:col-span-5 space-y-4">
          <div className="rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] shadow-sm dark:shadow-xl dark:shadow-black/40 p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-red-500/15 dark:border dark:border-red-500/30 text-[#DC2626] dark:text-red-400 flex items-center justify-center">
                <PhoneCall className="w-4.5 h-4.5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-stone-900 dark:text-[#F8FAFC]">
                  Danh bạ Đường dây nóng 24/7
                </h3>
                <p className="text-xs text-stone-500 dark:text-[#94A3B8]">
                  Chạm để gọi trực tiếp hoặc sao chép số liên hệ khẩn
                </p>
              </div>
            </div>

            {hotlines.length === 0 ? (
              <div className="rounded-xl border border-dashed border-stone-300 dark:border-slate-700/80 dark:bg-[#0D121C] p-8 text-center text-sm text-stone-500 dark:text-[#94A3B8]">
                Chưa có số đường dây nóng được thiết lập trên hệ thống. Ban điều hành sẽ cập nhật danh bạ liên hệ khẩn cấp tại đây.
              </div>
            ) : (
              <div className="space-y-3">
                {hotlines.map((hotline) => (
                  <div
                    key={hotline.id}
                    className="rounded-xl border border-[#E7E5E4] dark:border-slate-800/80 bg-[#F8F7F4] dark:bg-[#0D121C] p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${getHotlineBadgeStyle(
                            hotline.category
                          )}`}
                        >
                          {hotline.category}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-stone-900 dark:text-[#F8FAFC] truncate">
                        {hotline.name}
                      </p>
                      <p className="text-xs text-stone-500 dark:text-[#94A3B8] truncate">
                        {hotline.role}
                        {hotline.note ? ` · ${hotline.note}` : ''}
                      </p>
                      <p className="text-sm font-mono font-bold text-[#DC2626] dark:text-red-400 tabular-nums">
                        {hotline.phone}
                      </p>
                    </div>

                    <div className="flex flex-col gap-1.5 shrink-0">
                      <a
                        href={`tel:${hotline.phone.replace(/\s+/g, '')}`}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[40px] rounded-xl text-xs font-semibold bg-[#DC2626] hover:bg-rose-700 dark:hover:bg-red-500 text-white transition-colors"
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                        Gọi ngay
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopyPhone(hotline.phone)}
                        className="inline-flex items-center justify-center gap-1 px-3.5 min-h-[36px] rounded-xl text-[11px] font-medium border border-[#E7E5E4] dark:border-slate-700/80 bg-white dark:bg-[#131926] text-stone-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800/70 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        Sao chép
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Resident's Own SOS History */}
      <section className="rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] shadow-sm dark:shadow-xl dark:shadow-black/40 p-5 sm:p-6 space-y-4">
        <h3 className="text-base font-semibold text-stone-900 dark:text-[#F8FAFC]">
          Lịch sử tín hiệu SOS đã gửi ({alerts.length})
        </h3>

        {alerts.length === 0 ? (
          <p className="text-sm text-stone-500 dark:text-[#94A3B8]">
            Chưa có tín hiệu khẩn cấp nào được gửi từ tài khoản của bạn.
          </p>
        ) : (
          <div className="space-y-3">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className="rounded-xl border border-[#E7E5E4] dark:border-slate-800/80 dark:bg-[#0D121C] p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200/80 dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/30">
                      {alert.category}
                    </span>
                    <span className="text-xs font-mono text-stone-400 dark:text-[#64748B] tabular-nums">
                      {formatDateTimeVN(alert.createdAt)}
                    </span>
                  </div>
                  <EmergencyStatusTag status={alert.status} />
                </div>

                <p className="text-sm text-stone-700 dark:text-slate-300 whitespace-pre-line">
                  {alert.description}
                </p>

                {alert.attachmentUrl && (
                  <button
                    type="button"
                    onClick={() => setLightboxImage(alert.attachmentUrl!)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B91C1C] dark:text-amber-400 hover:underline cursor-pointer"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    Xem ảnh hiện trường đã gửi
                  </button>
                )}

                {alert.adminNote && (
                  <div className="rounded-lg bg-[#F8F7F4] dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 p-3 text-xs text-stone-700 dark:text-slate-300">
                    <span className="font-semibold text-stone-900 dark:text-[#F8FAFC]">
                      Ghi chú điều phối:
                    </span>{' '}
                    {alert.adminNote}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <ImageLightbox
        imageUrl={lightboxImage}
        title="Ảnh hiện trường khẩn cấp"
        onClose={() => setLightboxImage(null)}
      />
    </div>
  );
};
