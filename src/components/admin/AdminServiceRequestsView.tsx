import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileBadge2,
  Loader2,
  Paperclip,
  Search,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  AdminServiceRequest,
  AdminServiceStatus,
  AdminServiceType,
} from '@/src/types/models';
import { adminServiceRequestService } from '@/src/services/adminServiceRequestService';
import { adminAiService } from '@/src/services/adminAiService';
import {
  downloadAttachment,
  formatDateTimeVN,
  prepareAttachmentForFirestore,
} from '@/src/utils/formatters';
import { Drawer } from '@/src/components/ui/Drawer';
import { ImageLightbox } from '@/src/components/ui/Modal';
import { AdminServiceStatusTag } from '@/src/components/ui/StatusIndicator';

interface AdminServiceRequestsViewProps {
  requests: AdminServiceRequest[];
  onToast: (type: 'success' | 'error', message: string) => void;
}

const SERVICE_TYPES: AdminServiceType[] = [
  'Xác nhận thông tin cư trú',
  'Khai báo tạm trú/tạm vắng',
  'Giấy giới thiệu sinh hoạt',
  'Xác nhận hoàn cảnh/khác',
];

const PAGE_SIZE = 10;

export const AdminServiceRequestsView: React.FC<AdminServiceRequestsViewProps> = ({
  requests,
  onToast,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | AdminServiceStatus>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | AdminServiceType>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [selectedReq, setSelectedReq] = useState<AdminServiceRequest | null>(null);
  const [editStatus, setEditStatus] = useState<AdminServiceStatus>('processing');
  const [adminNote, setAdminNote] = useState('');
  const [suggestingAi, setSuggestingAi] = useState(false);
  const [resultUrl, setResultUrl] = useState('');
  const [resultName, setResultName] = useState('');
  const [processingFile, setProcessingFile] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requests.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (typeFilter !== 'all' && r.serviceType !== typeFilter) return false;
      if (!q) return true;
      return (
        r.residentName.toLowerCase().includes(q) ||
        r.householdCode.toLowerCase().includes(q) ||
        r.reason.toLowerCase().includes(q) ||
        r.serviceType.toLowerCase().includes(q)
      );
    });
  }, [requests, statusFilter, typeFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  const openDrawer = (req: AdminServiceRequest) => {
    setSelectedReq(req);
    setEditStatus(req.status);
    setAdminNote(req.adminNote || '');
    setResultUrl(req.resultAttachmentUrl || '');
    setResultName(req.resultAttachmentName || '');
  };

  const handleResultFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProcessingFile(true);
    try {
      const { dataUrl } = await prepareAttachmentForFirestore(file);
      setResultUrl(dataUrl);
      setResultName(file.name);
    } catch (err) {
      onToast(
        'error',
        err instanceof Error ? err.message : 'Không thể nén tệp kết quả.'
      );
    } finally {
      setProcessingFile(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReq) return;
    setSaving(true);
    try {
      await adminServiceRequestService.updateRequestStatus(selectedReq.id, {
        status: editStatus,
        adminNote,
        resultAttachmentUrl: resultUrl || undefined,
        resultAttachmentName: resultName || undefined,
      });
      setSelectedReq(null);
      onToast('success', 'Đã cập nhật tiến độ & trả kết quả hồ sơ hành chính.');
    } catch {
      onToast('error', 'Không thể cập nhật yêu cầu dịch vụ hành chính.');
    } finally {
      setSaving(false);
    }
  };

  const handleAiSuggestReply = async () => {
    if (!selectedReq) return;
    setSuggestingAi(true);
    try {
      const res = await adminAiService.suggestCitizenReply({
        kind: 'service',
        title: selectedReq.serviceType,
        category: selectedReq.serviceType,
        content: selectedReq.reason,
        residentName: selectedReq.residentName,
        householdCode: selectedReq.householdCode,
        status: editStatus,
      });
      setAdminNote(res.reply);
      onToast(
        'success',
        res.source === 'gemini'
          ? 'Gemini AI đã gợi ý câu trả lời chuẩn hành chính.'
          : 'Đã điền mẫu hướng dẫn hành chính gợi ý.'
      );
    } catch {
      onToast('error', 'Không thể tạo gợi ý phản hồi lúc này.');
    } finally {
      setSuggestingAi(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-stone-900 dark:text-[#F8FAFC]">
          Quản lý Dịch vụ Hành chính
        </h2>
        <p className="mt-1 text-sm text-stone-500 dark:text-[#94A3B8]">
          Tiếp nhận hồ sơ xin xác nhận cư trú, khai báo tạm trú/tạm vắng và trả kết quả điện tử cho cư dân.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-stone-200/70 dark:bg-[#0D121C] border border-transparent dark:border-slate-800/80 overflow-x-auto w-fit max-w-full">
          {(
            [
              { id: 'all', label: `Tất cả (${requests.length})` },
              { id: 'pending', label: 'Chờ tiếp nhận' },
              { id: 'processing', label: 'Đang xử lý' },
              { id: 'resolved', label: 'Hoàn thành' },
              { id: 'rejected', label: 'Từ chối' },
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
              placeholder="Tìm cư dân, mã hộ, nội dung..."
              className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-white dark:bg-[#0D121C] border border-[#E7E5E4] dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value as 'all' | AdminServiceType);
              setPage(1);
            }}
            className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#0D121C] border border-[#E7E5E4] dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20 w-full sm:w-60"
          >
            <option value="all">Tất cả loại thủ tục</option>
            {SERVICE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 shadow-sm dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] dark:shadow-xl dark:shadow-black/40 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <FileBadge2 className="w-10 h-10 text-stone-400 dark:text-[#64748B] mx-auto" />
            <h3 className="text-base font-semibold text-stone-900 dark:text-[#F8FAFC]">
              Chưa có hồ sơ dịch vụ hành chính phù hợp
            </h3>
            <p className="text-sm text-stone-500 dark:text-[#94A3B8]">
              Các yêu cầu xác nhận cư trú hoặc tạm trú do cư dân gửi sẽ hiển thị trực tiếp tại đây.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Stacked Cards */}
            <div className="md:hidden divide-y divide-stone-100 dark:divide-slate-800/80">
              {paginated.map((req) => (
                <div
                  key={req.id}
                  onClick={() => openDrawer(req)}
                  className="p-4 space-y-2.5 active:bg-[#F8F7F4] dark:active:bg-slate-800/50 transition-colors cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-stone-900 dark:text-[#F8FAFC]">
                        {req.residentName}
                      </p>
                      <p className="text-xs font-mono text-[#B91C1C] dark:text-amber-400 tabular-nums mt-0.5">
                        {req.householdCode} {req.phone ? `· ${req.phone}` : ''}
                      </p>
                    </div>
                    <div className="shrink-0">
                      <AdminServiceStatusTag status={req.status} />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-stone-700 dark:text-slate-300">
                      {req.serviceType}
                    </p>
                    <p className="text-xs text-stone-600 dark:text-[#94A3B8] line-clamp-2">
                      {req.reason}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-stone-100 dark:border-slate-800/80">
                    <span className="text-[11px] font-mono text-stone-500 dark:text-[#64748B] tabular-nums">
                      {formatDateTimeVN(req.createdAt)}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openDrawer(req);
                      }}
                      className="px-3.5 min-h-[40px] rounded-xl text-xs font-semibold bg-red-50 text-[#B91C1C] hover:bg-red-100 dark:bg-red-500/15 dark:text-amber-400 dark:border dark:border-red-500/30 dark:hover:bg-red-500/25 cursor-pointer"
                    >
                      Xem & Xử lý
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
                    <th className="py-3 px-4">Cư dân / Mã hộ</th>
                    <th className="py-3 px-4">Loại thủ tục</th>
                    <th className="py-3 px-4">Nội dung đề nghị</th>
                    <th className="py-3 px-4">Ngày gửi</th>
                    <th className="py-3 px-4">Trạng thái</th>
                    <th className="py-3 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-slate-800/80 text-sm">
                  {paginated.map((req) => (
                    <tr
                      key={req.id}
                      onClick={() => openDrawer(req)}
                      className="hover:bg-[#F8F7F4] dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <p className="font-semibold text-stone-900 dark:text-[#F8FAFC]">
                          {req.residentName}
                        </p>
                        <p className="text-xs font-mono text-[#B91C1C] dark:text-amber-400 tabular-nums">
                          {req.householdCode} {req.phone ? `· ${req.phone}` : ''}
                        </p>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-stone-700 dark:text-slate-300 font-medium">
                        {req.serviceType}
                      </td>
                      <td className="py-3 px-4 max-w-xs">
                        <p className="text-stone-600 dark:text-[#94A3B8] line-clamp-1">
                          {req.reason}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-xs font-mono text-stone-500 dark:text-[#64748B] tabular-nums whitespace-nowrap">
                        {formatDateTimeVN(req.createdAt)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <AdminServiceStatusTag status={req.status} />
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openDrawer(req);
                          }}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium bg-red-50 text-[#B91C1C] hover:bg-red-100 dark:bg-red-500/15 dark:text-amber-400 dark:border dark:border-red-500/30 dark:hover:bg-red-500/25 cursor-pointer"
                        >
                          Xem & Xử lý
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
                  Trang {safePage} / {totalPages} ({filtered.length} hồ sơ)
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

      {/* Processing Drawer */}
      <Drawer
        open={Boolean(selectedReq)}
        onClose={() => setSelectedReq(null)}
        title={selectedReq?.serviceType || 'Xử lý hồ sơ hành chính'}
        subtitle={
          selectedReq
            ? `${selectedReq.residentName} · Hộ ${selectedReq.householdCode} · ${formatDateTimeVN(
                selectedReq.createdAt
              )}`
            : undefined
        }
        widthClass="max-w-xl"
      >
        {selectedReq && (
          <form onSubmit={handleSave} className="space-y-5">
            <div className="rounded-xl bg-[#F8F7F4] dark:bg-[#0D121C] border border-[#E7E5E4] dark:border-slate-800/80 p-4 space-y-3">
              <p className="text-xs font-semibold text-stone-500 dark:text-[#64748B]">
                Nội dung đề nghị của cư dân
              </p>
              <p className="text-sm text-stone-800 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                {selectedReq.reason}
              </p>

              {selectedReq.attachmentUrl && (
                <div className="pt-2">
                  {selectedReq.attachmentUrl.startsWith('data:image/') ? (
                    <button
                      type="button"
                      onClick={() => setLightboxImage(selectedReq.attachmentUrl!)}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-700/80 text-xs font-medium text-[#B91C1C] dark:text-amber-400 hover:border-[#B91C1C] dark:hover:border-amber-500/40 cursor-pointer"
                    >
                      <Paperclip className="w-3.5 h-3.5" />
                      Xem ảnh giấy tờ đính kèm
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        downloadAttachment(
                          selectedReq.attachmentUrl,
                          selectedReq.attachmentName || 'ho_so_dinh_kem'
                        )
                      }
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-700/80 text-xs font-medium text-[#B91C1C] dark:text-amber-400 hover:border-[#B91C1C] dark:hover:border-amber-500/40 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Tải tệp đính kèm ({selectedReq.attachmentName || 'Tài liệu'})
                    </button>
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
                onChange={(e) => setEditStatus(e.target.value as AdminServiceStatus)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
              >
                <option value="pending">Chờ tiếp nhận</option>
                <option value="processing">Đang xử lý</option>
                <option value="resolved">Đã hoàn thành (Trả kết quả)</option>
                <option value="rejected">Từ chối / Yêu cầu bổ sung</option>
              </select>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <label className="block text-sm font-medium text-stone-700 dark:text-slate-300">
                  Ghi chú & Hướng dẫn trả kết quả cho cư dân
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
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder="Ghi chú lịch hẹn nhận bản cứng tại Nhà văn hóa TDP 5, hoặc lý do cần bổ sung giấy tờ..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
                Đính kèm tệp / ảnh kết quả trả về cho cư dân (&lt; 300KB)
              </label>
              <label className="flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl border-2 border-dashed border-stone-300 dark:border-slate-700/80 dark:bg-[#0D121C] hover:border-[#D97706] dark:hover:border-amber-500/60 cursor-pointer text-sm text-stone-600 dark:text-slate-300">
                {processingFile ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#D97706]" />
                ) : (
                  <Upload className="w-4 h-4 text-[#D97706] dark:text-amber-400" />
                )}
                <span>
                  {processingFile
                    ? 'Đang nén tệp...'
                    : resultName
                    ? `Đã gắn kết quả: ${resultName}`
                    : 'Chọn ảnh chụp giấy xác nhận hoặc văn bản PDF (< 300KB)'}
                </span>
                <input
                  type="file"
                  accept="image/*,.pdf,.doc,.docx"
                  className="hidden"
                  onChange={handleResultFileChange}
                />
              </label>
            </div>

            <div className="pt-4 border-t border-[#E7E5E4] dark:border-slate-800/80 flex flex-col-reverse sm:flex-row justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSelectedReq(null)}
                className="px-4 min-h-[44px] rounded-xl text-sm font-medium text-stone-700 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800/70 cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={saving || processingFile}
                className="px-4 min-h-[44px] rounded-xl text-sm font-semibold bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#EF4444] dark:shadow-lg dark:shadow-red-950/50 text-white disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Đang lưu...' : 'Lưu & Gửi kết quả'}
              </button>
            </div>
          </form>
        )}
      </Drawer>

      <ImageLightbox
        imageUrl={lightboxImage}
        title="Tài liệu dịch vụ hành chính"
        onClose={() => setLightboxImage(null)}
      />
    </div>
  );
};
