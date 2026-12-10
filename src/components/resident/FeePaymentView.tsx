import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  Loader2,
  QrCode,
  Receipt,
  Upload,
  Wallet,
} from 'lucide-react';
import {
  FeeCampaign,
  Household,
  Member,
  Transaction,
  VietQRSettings,
} from '@/src/types/models';
import { feeService } from '@/src/services/feeService';
import {
  buildTransferContent,
  buildVietQRUrl,
  formatDateTimeVN,
  formatDateVN,
  formatVND,
  prepareAttachmentForFirestore,
} from '@/src/utils/formatters';
import { TransactionStatusTag } from '@/src/components/ui/StatusIndicator';
import { ImageLightbox, Modal } from '@/src/components/ui/Modal';

interface FeePaymentViewProps {
  household: Household | undefined;
  members: Member[];
  campaigns: FeeCampaign[];
  transactions: Transaction[];
  vietqrSettings: VietQRSettings | null;
  onToast: (type: 'success' | 'error', message: string) => void;
}

export const FeePaymentView: React.FC<FeePaymentViewProps> = ({
  household,
  members,
  campaigns,
  transactions,
  vietqrSettings,
  onToast,
}) => {
  const [activeTab, setActiveTab] = useState<'due' | 'history'>('due');
  const [payingCampaign, setPayingCampaign] = useState<FeeCampaign | null>(null);
  const [proofPreview, setProofPreview] = useState<string>('');
  const [proofFileName, setProofFileName] = useState<string>('');
  const [proofSizeKb, setProofSizeKb] = useState<number>(0);
  const [compressing, setCompressing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [note, setNote] = useState<string>('');
  const [qrFailed, setQrFailed] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  const memberCount = Math.max(members.length, 1);

  const campaignItems = useMemo(() => {
    if (!household) return [];
    return campaigns.map((campaign) => {
      const amount =
        campaign.calculationType === 'per_household'
          ? campaign.unitAmount
          : campaign.unitAmount * memberCount;
      const tx = transactions.find(
        (t) => t.campaignId === campaign.id && t.householdId === household.id
      );
      return {
        campaign,
        amount,
        transaction: tx,
        status: tx?.status ?? ('unpaid' as const),
      };
    });
  }, [campaigns, household, memberCount, transactions]);

  const historyTransactions = useMemo(() => {
    if (!household) return [];
    return transactions
      .filter((t) => t.householdId === household.id)
      .sort((a, b) => {
        const timeA = a.submittedAt ? new Date(a.submittedAt).getTime() : 0;
        const timeB = b.submittedAt ? new Date(b.submittedAt).getTime() : 0;
        return timeB - timeA;
      });
  }, [household, transactions]);

  const openPayModal = (campaign: FeeCampaign) => {
    setPayingCampaign(campaign);
    setProofPreview('');
    setProofFileName('');
    setProofSizeKb(0);
    setNote('');
    setQrFailed(false);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCompressing(true);
    try {
      const { dataUrl, byteSize } = await prepareAttachmentForFirestore(file);
      setProofPreview(dataUrl);
      setProofFileName(file.name);
      setProofSizeKb(Math.round(byteSize / 1024));
    } catch (err) {
      onToast(
        'error',
        err instanceof Error
          ? err.message
          : 'Không thể nén ảnh biên lai xuống dưới 300KB.'
      );
    } finally {
      setCompressing(false);
    }
  };

  const handleCopy = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(label);
      setTimeout(() => setCopiedField(null), 1500);
    } catch {
      onToast('error', 'Trình duyệt không hỗ trợ sao chép tự động.');
    }
  };

  const handleSubmitProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!household || !payingCampaign) return;
    if (!proofPreview) {
      onToast('error', 'Vui lòng tải lên ảnh chụp màn hình biên lai chuyển khoản.');
      return;
    }

    const amount =
      payingCampaign.calculationType === 'per_household'
        ? payingCampaign.unitAmount
        : payingCampaign.unitAmount * memberCount;

    const existingTx = transactions.find(
      (t) => t.campaignId === payingCampaign.id && t.householdId === household.id
    );

    setSubmitting(true);
    try {
      await feeService.submitPaymentProof({
        campaignId: payingCampaign.id,
        household,
        amount,
        proofImageUrl: proofPreview,
        note,
        existingTransactionId: existingTx?.id,
      });

      setPayingCampaign(null);
      onToast(
        'success',
        'Đã gửi minh chứng thanh toán lên Firestore. Ban quản lý sẽ đối soát trong 24h.'
      );
    } catch {
      onToast('error', 'Không thể gửi minh chứng thanh toán. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!household) {
    return (
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center">
        <Wallet className="w-10 h-10 text-slate-400 mx-auto mb-3" />
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Vui lòng liên kết mã hộ khẩu để xem các khoản phí áp dụng.
        </p>
      </div>
    );
  }

  const payingAmount = payingCampaign
    ? payingCampaign.calculationType === 'per_household'
      ? payingCampaign.unitAmount
      : payingCampaign.unitAmount * memberCount
    : 0;

  const transferContent = payingCampaign
    ? buildTransferContent(household.code, payingCampaign.title)
    : '';

  const activeBankId =
    vietqrSettings?.bankId || payingCampaign?.bankId || '';
  const activeAccountNo =
    vietqrSettings?.accountNo || payingCampaign?.accountNo || '';
  const activeAccountName =
    vietqrSettings?.accountName || payingCampaign?.accountName || '';

  const vietQrUrl = payingCampaign
    ? buildVietQRUrl(payingCampaign, payingAmount, household.code, vietqrSettings)
    : '';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            Thu phí & Thanh toán VietQR
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Mã hộ <span className="font-mono font-medium">{household.code}</span> · {members.length} nhân khẩu
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('due')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
              activeTab === 'due'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Khoản phí cần đóng ({campaignItems.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
              activeTab === 'history'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Lịch sử giao dịch ({historyTransactions.length})
          </button>
        </div>
      </div>

      {activeTab === 'due' ? (
        <div className="space-y-4">
          {campaignItems.length === 0 ? (
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Hiện chưa có đợt thu phí nào được phát hành.
              </p>
            </div>
          ) : (
            campaignItems.map(({ campaign, amount, transaction, status }) => (
              <div
                key={campaign.id}
                className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
              >
                <div className="space-y-2 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>
                      {campaign.calculationType === 'per_household'
                        ? `Cố định theo hộ (${formatVND(campaign.unitAmount)}/hộ)`
                        : `Theo nhân khẩu (${formatVND(campaign.unitAmount)} × ${memberCount} người)`}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">Hạn nộp: {formatDateVN(campaign.dueDate)}</span>
                  </div>
                  <h3 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {campaign.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {campaign.description}
                  </p>
                  {status === 'rejected' && transaction?.rejectionReason && (
                    <div className="mt-2 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-xs text-rose-700 dark:text-rose-300">
                      <span className="font-semibold">Lý do từ chối:</span>{' '}
                      {transaction.rejectionReason}
                    </div>
                  )}
                </div>

                <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between gap-3 pt-4 lg:pt-0 border-t lg:border-t-0 border-slate-100 dark:border-slate-800 shrink-0">
                  <div className="text-left lg:text-right">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Số tiền phải đóng</p>
                    <p className="text-xl font-bold font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                      {formatVND(amount)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <TransactionStatusTag status={status} />
                    {(status === 'unpaid' || status === 'rejected') && (
                      <button
                        type="button"
                        onClick={() => openPayModal(campaign)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap shrink-0"
                      >
                        <QrCode className="w-4 h-4" />
                        {status === 'rejected' ? 'Gửi lại minh chứng' : 'Thanh toán ngay'}
                      </button>
                    )}
                    {(status === 'pending' || status === 'paid') && transaction?.proofImageUrl && (
                      <button
                        type="button"
                        onClick={() => setLightboxImage(transaction.proofImageUrl || null)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Xem biên lai
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
          {historyTransactions.length === 0 ? (
            <div className="p-10 text-center">
              <Receipt className="w-9 h-9 text-slate-400 mx-auto mb-2.5" />
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Hộ gia đình chưa có giao dịch thanh toán nào.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4">Khoản thu</th>
                    <th className="py-3 px-4">Thời gian nộp</th>
                    <th className="py-3 px-4 text-right">Số tiền</th>
                    <th className="py-3 px-4">Trạng thái duyệt</th>
                    <th className="py-3 px-4 text-right">Biên lai</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {historyTransactions.map((tx) => {
                    const camp = campaigns.find((c) => c.id === tx.campaignId);
                    return (
                      <tr
                        key={tx.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <p className="font-medium text-slate-900 dark:text-slate-100">
                            {camp?.title ?? 'Khoản thu Tổ dân phố'}
                          </p>
                          {tx.note && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              {tx.note}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                          {formatDateTimeVN(tx.submittedAt || '')}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                          {formatVND(tx.amount)}
                        </td>
                        <td className="py-3.5 px-4">
                          <TransactionStatusTag status={tx.status} />
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {tx.proofImageUrl ? (
                            <button
                              type="button"
                              onClick={() => setLightboxImage(tx.proofImageUrl || null)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Xem ảnh
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* VietQR Payment Modal */}
      <Modal
        open={Boolean(payingCampaign)}
        onClose={() => setPayingCampaign(null)}
        title={payingCampaign?.title || 'Thanh toán VietQR'}
        subtitle="Quét mã QR bằng ứng dụng ngân hàng và tải ảnh biên lai để hoàn tất."
        maxWidthClass="max-w-2xl"
      >
        {payingCampaign && (
          <form onSubmit={handleSubmitProof} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              {/* Left: VietQR Code */}
              <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 flex flex-col items-center text-center">
                {vietQrUrl && !qrFailed ? (
                  <img
                    src={vietQrUrl}
                    alt={`Mã VietQR thanh toán ${payingCampaign.title}`}
                    referrerPolicy="no-referrer"
                    onError={() => setQrFailed(true)}
                    className="w-56 h-auto rounded-lg bg-white p-2 border border-slate-200"
                  />
                ) : (
                  <div className="w-56 h-56 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center p-4">
                    <QrCode className="w-14 h-14 text-indigo-600 dark:text-indigo-400 mb-2" />
                    <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      {vietQrUrl
                        ? 'Chuyển khoản thủ công theo thông tin bên cạnh'
                        : 'Chưa cấu hình tài khoản ngân hàng nhận phí. Vui lòng liên hệ Ban quản lý Tổ dân phố 5.'}
                    </p>
                  </div>
                )}
                <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                  Hỗ trợ mọi ứng dụng Ngân hàng & Ví điện tử tại Việt Nam
                </p>
              </div>

              {/* Right: Bank Transfer Details */}
              <div className="space-y-3 text-sm">
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Ngân hàng thụ hưởng</p>
                  <p className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                    {activeBankId && activeAccountName
                      ? `${activeBankId} · ${activeAccountName}`
                      : 'Chưa cấu hình tài khoản nhận phí'}
                  </p>
                </div>

                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Số tài khoản</p>
                    <p className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                      {activeAccountNo || '—'}
                    </p>
                  </div>
                  {activeAccountNo && (
                    <button
                      type="button"
                      onClick={() => handleCopy('account', activeAccountNo)}
                      className="p-2 rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                      title="Sao chép số tài khoản"
                    >
                      {copiedField === 'account' ? (
                        <Check className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  )}
                </div>

                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Số tiền chính xác</p>
                    <p className="mt-0.5 font-mono font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                      {formatVND(payingAmount)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy('amount', String(payingAmount))}
                    className="p-2 rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                    title="Sao chép số tiền"
                  >
                    {copiedField === 'amount' ? (
                      <Check className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>

                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Nội dung chuyển khoản
                    </p>
                    <p className="mt-0.5 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 break-all">
                      {transferContent}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy('content', transferContent)}
                    className="p-2 rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800 shrink-0"
                    title="Sao chép nội dung chuyển khoản"
                  >
                    {copiedField === 'content' ? (
                      <Check className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Proof Upload Area */}
            <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Tải lên ảnh minh chứng chuyển khoản <span className="text-rose-500">*</span>
              </label>

              <label className="flex flex-col items-center justify-center gap-2 p-5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-950/60 hover:border-indigo-500 cursor-pointer transition-colors">
                {compressing ? (
                  <Loader2 className="w-5 h-5 text-indigo-600 animate-spin" />
                ) : (
                  <Upload className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                )}
                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  {compressing
                    ? 'Đang nén ảnh dưới 300KB...'
                    : proofFileName
                    ? `Đã chọn: ${proofFileName}`
                    : 'Chọn ảnh chụp biên lai từ thiết bị'}
                </span>
                <span className="text-xs text-slate-400">
                  Tự động nén ảnh Base64 dưới 300KB để lưu trực tiếp vào Firestore
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {proofPreview && (
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 bg-slate-50 dark:bg-slate-950 flex items-center gap-4">
                  <img
                    src={proofPreview}
                    alt="Xem trước biên lai"
                    className="w-16 h-20 object-cover rounded border border-slate-200 dark:border-slate-700"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {proofFileName}
                    </p>
                    <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-0.5 tabular-nums">
                      Đã nén Base64 ({proofSizeKb} KB / 300 KB) · Sẵn sàng lưu Firestore
                    </p>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Ghi chú thêm (không bắt buộc)
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Ví dụ: Đã chuyển khoản từ tài khoản VCB..."
                  className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setPayingCampaign(null)}
                className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={submitting || compressing}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-60"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                Gửi minh chứng thanh toán
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ImageLightbox
        imageUrl={lightboxImage}
        title="Biên lai chuyển khoản"
        onClose={() => setLightboxImage(null)}
      />
    </div>
  );
};
