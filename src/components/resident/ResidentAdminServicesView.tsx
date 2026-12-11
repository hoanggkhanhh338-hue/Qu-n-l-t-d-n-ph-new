import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  FileBadge2,
  FileCheck2,
  Loader2,
  Paperclip,
  Plus,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  AdminServiceRequest,
  AdminServiceStatus,
  AdminServiceType,
  Household,
  User,
} from '@/src/types/models';
import { adminServiceRequestService } from '@/src/services/adminServiceRequestService';
import { residentAiService } from '@/src/services/residentAiService';
import {
  downloadAttachment,
  formatDateTimeVN,
  prepareAttachmentForFirestore,
} from '@/src/utils/formatters';
import { ImageLightbox, Modal } from '@/src/components/ui/Modal';
import { AdminServiceStatusTag } from '@/src/components/ui/StatusIndicator';

interface ResidentAdminServicesViewProps {
  user: User;
  household: Household | undefined;
  requests: AdminServiceRequest[];
  onToast: (type: 'success' | 'error', message: string) => void;
}

const SERVICE_TYPES: AdminServiceType[] = [
  'Xác nhận thông tin cư trú',
  'Khai báo tạm trú/tạm vắng',
  'Giấy giới thiệu sinh hoạt',
  'Xác nhận hoàn cảnh/khác',
];

const STEPS: Array<{ key: AdminServiceStatus; label: string }> = [
  { key: 'pending', label: 'Chờ tiếp nhận' },
  { key: 'processing', label: 'Đang xử lý' },
  { key: 'resolved', label: 'Hoàn thành' },
];

export const ResidentAdminServicesView: React.FC<ResidentAdminServicesViewProps> = ({
  user,
  household,
  requests,
  onToast,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [serviceType, setServiceType] = useState<AdminServiceType>(
    'Xác nhận thông tin cư trú'
  );
  const [reason, setReason] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [processingFile, setProcessingFile] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [aiDrafting, setAiDrafting] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  const summary = useMemo(() => {
    const total = requests.length;
    const processing = requests.filter(
      (r) => r.status === 'pending' || r.status === 'processing'
    ).length;
    const resolved = requests.filter((r) => r.status === 'resolved').length;
    return { total, processing, resolved };
  }, [requests]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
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
        err instanceof Error ? err.message : 'Không thể xử lý tệp đính kèm.'
      );
    } finally {
      setProcessingFile(false);
      e.target.value = '';
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return;
    setSubmitting(true);
    try {
      await adminServiceRequestService.createRequest({
        userId: user.id,
        householdId: household?.id || user.householdCode || user.id,
        householdCode: household?.code || user.householdCode || 'TDP5',
        residentName: user.fullName,
        phone: user.phone || household?.phone || '',
        serviceType,
        reason,
        attachmentUrl: attachmentUrl || undefined,
        attachmentName: attachmentName || undefined,
      });
      setModalOpen(false);
      setReason('');
      setAttachmentUrl('');
      setAttachmentName('');
      onToast('success', 'Đã gửi yêu cầu thủ tục hành chính tới Ban điều hành Tổ dân phố 5.');
    } catch {
      onToast('error', 'Không thể gửi yêu cầu dịch vụ hành chính.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAiDraftService = async () => {
    setAiDrafting(true);
    try {
      const result = await residentAiService.draftServiceReason({
        serviceType,
        notes: reason.trim(),
        residentName: user.fullName,
        cccd: user.cccd || '',
        householdCode: household?.code || user.householdCode || '',
        address: household?.address || user.houseNumber || 'Tổ dân phố 5 - Phường Thiên Hương',
      });
      setReason(result.reason);
      onToast(
        'success',
        result.source === 'gemini'
          ? 'AI đã soạn xong lý do chuẩn hành chính kèm thông tin cá nhân và lời cam đoan.'
          : 'Đã điền mẫu lý do chuẩn hành chính. Vui lòng rà soát lại trước khi gửi.'
      );
    } finally {
      setAiDrafting(false);
    }
  };

  const getStepIndex = (status: AdminServiceStatus): number => {
    if (status === 'pending') return 0;
    if (status === 'processing') return 1;
    return 2;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
            Dịch vụ hành chính trực tuyến
          </h2>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            Nộp hồ sơ xin xác nhận, khai báo tạm trú/tạm vắng và nhận kết quả xử lý từ Ban điều hành Tổ dân phố 5.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-xl text-sm font-semibold bg-[#B91C1C] hover:bg-[#991B1B] text-white shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Tạo yêu cầu thủ tục
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="rounded-[14px] bg-white dark:bg-[#1C1917] border border-[#E7E5E4] dark:border-[#2E2826] shadow-sm p-3.5 sm:p-4 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-medium text-stone-500 dark:text-stone-400">
              Tổng hồ sơ đã gửi
            </p>
            <p className="mt-1 text-xl sm:text-2xl font-bold font-mono text-stone-900 dark:text-stone-100 tabular-nums">
              {summary.total}
            </p>
          </div>
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <FileBadge2 className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
          </div>
        </div>

        <div className="rounded-[14px] bg-white dark:bg-[#1C1917] border border-[#E7E5E4] dark:border-[#2E2826] shadow-sm p-3.5 sm:p-4 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-medium text-stone-500 dark:text-stone-400">
              Đang xử lý
            </p>
            <p className="mt-1 text-xl sm:text-2xl font-bold font-mono text-[#D97706] dark:text-amber-400 tabular-nums">
              {summary.processing}
            </p>
          </div>
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-[#D97706] dark:text-amber-400 flex items-center justify-center shrink-0">
            <Clock className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
          </div>
        </div>

        <div className="col-span-2 sm:col-span-1 rounded-[14px] bg-white dark:bg-[#1C1917] border border-[#E7E5E4] dark:border-[#2E2826] shadow-sm p-3.5 sm:p-4 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-medium text-stone-500 dark:text-stone-400">
              Đã hoàn thành trả kết quả
            </p>
            <p className="mt-1 text-xl sm:text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
              {summary.resolved}
            </p>
          </div>
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <FileCheck2 className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
          </div>
        </div>
      </div>

      {/* Request List */}
      {requests.length === 0 ? (
        <div className="rounded-[14px] bg-white dark:bg-[#1C1917] border border-[#E7E5E4] dark:border-[#2E2826] shadow-sm p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#F8F7F4] dark:bg-[#141211] text-stone-400 mx-auto flex items-center justify-center">
            <FileBadge2 className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">
            Bạn chưa gửi yêu cầu hành chính nào
          </h3>
          <p className="text-sm text-stone-500 dark:text-stone-400 max-w-md mx-auto">
            Khi cần xác nhận cư trú, khai báo tạm trú/tạm vắng hoặc xin giấy giới thiệu sinh hoạt, hãy tạo yêu cầu trực tuyến tại đây.
          </p>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-[#B91C1C] hover:bg-[#991B1B] text-white cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Tạo yêu cầu đầu tiên
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((req) => {
            const activeStep = getStepIndex(req.status);
            const isRejected = req.status === 'rejected';
            const isProofImage = req.attachmentUrl?.startsWith('data:image/');
            const isResultImage = req.resultAttachmentUrl?.startsWith('data:image/');

            return (
              <article
                key={req.id}
                className="rounded-[14px] bg-white dark:bg-[#1C1917] border border-[#E7E5E4] dark:border-[#2E2826] shadow-sm p-5 sm:p-6 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-50 text-[#B91C1C] border border-red-200/80 dark:bg-red-950/60 dark:text-amber-300 dark:border-red-900/60">
                        {req.serviceType}
                      </span>
                      <span className="text-xs font-mono text-stone-400 tabular-nums">
                        {formatDateTimeVN(req.createdAt)}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">
                      Hồ sơ #{req.id.slice(-6).toUpperCase()} · Hộ {req.householdCode}
                    </h3>
                  </div>

                  <AdminServiceStatusTag status={req.status} />
                </div>

                {/* Progress Stepper */}
                <div className="grid grid-cols-3 gap-2 pt-1">
                  {STEPS.map((step, idx) => {
                    const reached = idx <= activeStep;
                    const stepLabel =
                      idx === 2 && isRejected ? 'Từ chối / Cần bổ sung' : step.label;
                    const barColor = !reached
                      ? 'bg-stone-200 dark:bg-[#2E2826]'
                      : idx === 2 && isRejected
                      ? 'bg-[#DC2626]'
                      : idx === 2 && req.status === 'resolved'
                      ? 'bg-emerald-500'
                      : 'bg-[#B91C1C]';

                    return (
                      <div key={step.key} className="space-y-1.5">
                        <div className={`h-1.5 rounded-full transition-colors ${barColor}`} />
                        <p
                          className={`text-[11px] font-medium flex items-center gap-1 ${
                            reached
                              ? idx === 2 && isRejected
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-stone-800 dark:text-stone-200'
                              : 'text-stone-400 dark:text-stone-500'
                          }`}
                        >
                          {reached && idx === 2 && req.status === 'resolved' && (
                            <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                          )}
                          <span className="truncate">{stepLabel}</span>
                        </p>
                      </div>
                    );
                  })}
                </div>

                <p className="text-sm text-stone-600 dark:text-stone-300 whitespace-pre-line leading-relaxed">
                  {req.reason}
                </p>

                {req.attachmentUrl && (
                  <div className="flex flex-wrap items-center gap-3">
                    {isProofImage ? (
                      <button
                        type="button"
                        onClick={() => setLightboxImage(req.attachmentUrl!)}
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#F8F7F4] dark:bg-[#141211] border border-[#E7E5E4] dark:border-[#2E2826] text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                      >
                        <Paperclip className="w-3.5 h-3.5 text-[#B91C1C] dark:text-amber-400" />
                        Xem giấy tờ đính kèm ({req.attachmentName || 'Ảnh minh chứng'})
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          downloadAttachment(
                            req.attachmentUrl,
                            req.attachmentName || 'giay_to_dinh_kem'
                          )
                        }
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#F8F7F4] dark:bg-[#141211] border border-[#E7E5E4] dark:border-[#2E2826] text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-[#B91C1C] dark:text-amber-400" />
                        {req.attachmentName || 'Tải tệp đính kèm'}
                      </button>
                    )}
                  </div>
                )}

                {(req.adminNote || req.resultAttachmentUrl) && (
                  <div
                    className={`rounded-xl p-4 border space-y-3 ${
                      isRejected
                        ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200/80 dark:border-rose-800/60'
                        : 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200/80 dark:border-emerald-800/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p
                        className={`text-xs font-semibold ${
                          isRejected
                            ? 'text-rose-800 dark:text-rose-300'
                            : 'text-emerald-800 dark:text-emerald-300'
                        }`}
                      >
                        Kết quả & Phản hồi từ Ban điều hành Tổ dân phố 5
                      </p>
                      <span className="text-[11px] font-mono text-stone-400 tabular-nums">
                        {formatDateTimeVN(req.updatedAt)}
                      </span>
                    </div>

                    {req.adminNote && (
                      <p className="text-sm text-stone-700 dark:text-stone-200 whitespace-pre-line">
                        {req.adminNote}
                      </p>
                    )}

                    {req.resultAttachmentUrl && (
                      <div className="flex flex-wrap items-center gap-2.5 pt-1">
                        {isResultImage && (
                          <button
                            type="button"
                            onClick={() => setLightboxImage(req.resultAttachmentUrl!)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-[#141211] border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 cursor-pointer"
                          >
                            Xem ảnh kết quả
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            downloadAttachment(
                              req.resultAttachmentUrl,
                              req.resultAttachmentName || 'ket_qua_thu_tuc'
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Tải kết quả ({req.resultAttachmentName || 'Văn bản trả về'})
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Create Request Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Tạo yêu cầu dịch vụ hành chính"
        subtitle={`Hộ khẩu: ${household?.code || user.householdCode || 'TDP5'} · Người đề nghị: ${user.fullName}`}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1.5">
              Loại thủ tục hành chính
            </label>
            <select
              value={serviceType}
              onChange={(e) => setServiceType(e.target.value as AdminServiceType)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#141211] border border-stone-300 dark:border-[#2E2826] text-sm focus:outline-none focus:ring-2 focus:ring-[#B91C1C]"
            >
              {SERVICE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label className="text-sm font-medium text-stone-700 dark:text-stone-300">
                Lý do & Nội dung chi tiết
              </label>
              <button
                type="button"
                onClick={handleAiDraftService}
                disabled={aiDrafting}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-[#B91C1C] to-[#991B1B] hover:from-[#991B1B] hover:to-[#7F1D1D] text-white border border-[#D97706]/40 shadow-xs transition-all disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {aiDrafting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-200" />
                    Đang soạn đơn...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                    AI Soạn lý do chuẩn hành chính
                  </>
                )}
              </button>
            </div>
            <textarea
              rows={6}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Nhập ý chính (vd: xác nhận để bổ sung hồ sơ xin việc) rồi bấm 'AI Soạn lý do chuẩn hành chính'..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#141211] border border-stone-300 dark:border-[#2E2826] text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-[#B91C1C]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1.5">
              Đính kèm ảnh giấy tờ / tài liệu minh chứng (tùy chọn)
            </label>
            <label className="flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl border-2 border-dashed border-stone-300 dark:border-[#2E2826] hover:border-[#B91C1C] cursor-pointer text-sm text-stone-600 dark:text-stone-300">
              <Upload className="w-4 h-4 text-[#B91C1C] dark:text-amber-400" />
              <span>
                {processingFile
                  ? 'Đang nén tệp...'
                  : attachmentName
                  ? `Đã chọn: ${attachmentName}`
                  : 'Chọn ảnh chụp CCCD/hồ sơ (tự động nén < 300KB)'}
              </span>
              <input
                type="file"
                accept="image/*,.pdf,.doc,.docx"
                className="hidden"
                onChange={handleFileChange}
              />
            </label>
          </div>

          <div className="pt-2 flex flex-col-reverse sm:flex-row justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 min-h-[44px] rounded-xl text-sm font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting || processingFile}
              className="px-4 min-h-[44px] rounded-xl text-sm font-semibold bg-[#B91C1C] hover:bg-[#991B1B] text-white disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Đang gửi...' : 'Gửi yêu cầu'}
            </button>
          </div>
        </form>
      </Modal>

      <ImageLightbox
        imageUrl={lightboxImage}
        title="Tài liệu dịch vụ hành chính"
        onClose={() => setLightboxImage(null)}
      />
    </div>
  );
};
