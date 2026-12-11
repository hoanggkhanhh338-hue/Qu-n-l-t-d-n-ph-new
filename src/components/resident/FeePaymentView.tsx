import React, { useMemo, useState } from 'react';
import {
  BadgeCheck,
  CalendarClock,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Eye,
  FileCheck2,
  Loader2,
  QrCode,
  Receipt,
  Search,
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

const HISTORY_PAGE_SIZE = 8;

function getCountdownLabel(dueDate: string): {
  text: string;
  tone: 'neutral' | 'warning' | 'danger';
} {
  if (!dueDate) return { text: 'Không giới hạn', tone: 'neutral' };
  const target = new Date(dueDate);
  if (Number.isNaN(target.getTime())) return { text: dueDate, tone: 'neutral' };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  const diffDays = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) {
    return { text: `Quá hạn ${Math.abs(diffDays)} ngày`, tone: 'danger' };
  }
  if (diffDays === 0) {
    return { text: 'Hạn cuối hôm nay', tone: 'danger' };
  }
  if (diffDays <= 7) {
    return { text: `Còn ${diffDays} ngày`, tone: 'warning' };
  }
  return { text: `Còn ${diffDays} ngày`, tone: 'neutral' };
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
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [note, setNote] = useState<string>('');
  const [qrFailed, setQrFailed] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [historySearch, setHistorySearch] = useState('');
  const [historyPage, setHistoryPage] = useState(1);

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

  const summary = useMemo(() => {
    const dueItems = campaignItems.filter(
      (i) => i.status === 'unpaid' || i.status === 'rejected'
    );
    const pendingItems = campaignItems.filter((i) => i.status === 'pending');
    const paidItems = campaignItems.filter((i) => i.status === 'paid');

    const totalDueAmount = dueItems.reduce((acc, i) => acc + i.amount, 0);
    const totalPaidAmount = paidItems.reduce((acc, i) => acc + i.amount, 0);

    const nearestDue = [...dueItems].sort((a, b) =>
      a.campaign.dueDate.localeCompare(b.campaign.dueDate)
    )[0];

    return {
      dueCount: dueItems.length,
      pendingCount: pendingItems.length,
      paidCount: paidItems.length,
      totalDueAmount,
      totalPaidAmount,
      nearestDue,
    };
  }, [campaignItems]);

  const historyTransactions = useMemo(() => {
    if (!household) return [];
    const q = historySearch.trim().toLowerCase();
    return transactions
      .filter((t) => t.householdId === household.id)
      .filter((t) => {
        if (!q) return true;
        const camp = campaigns.find((c) => c.id === t.campaignId);
        return (
          (camp?.title || '').toLowerCase().includes(q) ||
          (t.note || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const timeA = a.submittedAt ? new Date(a.submittedAt).getTime() : 0;
        const timeB = b.submittedAt ? new Date(b.submittedAt).getTime() : 0;
        return timeB - timeA;
      });
  }, [campaigns, historySearch, household, transactions]);

  const totalHistoryPages = Math.max(
    1,
    Math.ceil(historyTransactions.length / HISTORY_PAGE_SIZE)
  );
  const safeHistoryPage = Math.min(historyPage, totalHistoryPages);
  const pagedHistory = historyTransactions.slice(
    (safeHistoryPage - 1) * HISTORY_PAGE_SIZE,
    safeHistoryPage * HISTORY_PAGE_SIZE
  );

  const openPayModal = (campaign: FeeCampaign) => {
    setPayingCampaign(campaign);
    setProofPreview('');
    setProofFileName('');
    setProofSizeKb(0);
    setNote('');
    setQrFailed(false);
    setIsDragging(false);
  };

  const processProofFile = async (file: File) => {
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

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processProofFile(file);
  };

  const handleDrop = async (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await processProofFile(file);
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
      <div className="rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] p-10 text-center shadow-sm dark:shadow-xl dark:shadow-black/40">
        <Wallet className="w-10 h-10 text-stone-400 dark:text-[#64748B] mx-auto mb-3" />
        <p className="text-sm text-stone-500 dark:text-[#94A3B8]">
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

  const activeBankId = vietqrSettings?.bankId || payingCampaign?.bankId || '';
  const activeAccountNo = vietqrSettings?.accountNo || payingCampaign?.accountNo || '';
  const activeAccountName =
    vietqrSettings?.accountName || payingCampaign?.accountName || '';

  const vietQrUrl = payingCampaign
    ? buildVietQRUrl(payingCampaign, payingAmount, household.code, vietqrSettings)
    : '';

  return (
    <div className="space-y-6">
      {/* Header + Segmented View Switch */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-stone-900 dark:text-[#F8FAFC]">
            Thu phí & Thanh toán VietQR
          </h2>
          <p className="mt-1 text-sm text-stone-500 dark:text-[#94A3B8]">
            Mã hộ <span className="font-mono font-semibold text-[#B91C1C] dark:text-amber-400">{household.code}</span> ·{' '}
            <span className="tabular-nums">{members.length} nhân khẩu</span>
          </p>
        </div>

        <div className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto p-1 rounded-xl bg-stone-200/70 dark:bg-[#0D121C] border border-transparent dark:border-slate-800/90">
          <button
            type="button"
            onClick={() => setActiveTab('due')}
            className={`px-3 sm:px-4 min-h-[40px] rounded-lg text-xs sm:text-sm font-medium transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'due'
                ? 'bg-white dark:bg-[#131926] text-[#991B1B] dark:text-amber-400 shadow-xs dark:border dark:border-slate-700/80'
                : 'text-stone-600 dark:text-[#94A3B8] hover:text-stone-900 dark:hover:text-[#F8FAFC]'
            }`}
          >
            Khoản phí ({campaignItems.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`px-3 sm:px-4 min-h-[40px] rounded-lg text-xs sm:text-sm font-medium transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'history'
                ? 'bg-white dark:bg-[#131926] text-[#991B1B] dark:text-amber-400 shadow-xs dark:border dark:border-slate-700/80'
                : 'text-stone-600 dark:text-[#94A3B8] hover:text-stone-900 dark:hover:text-[#F8FAFC]'
            }`}
          >
            Lịch sử ({historyTransactions.length})
          </button>
        </div>
      </div>

      {/* Fintech Summary Strip */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-xl bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] shadow-sm dark:shadow-xl dark:shadow-black/40 p-3.5 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] sm:text-xs font-medium text-stone-500 dark:text-[#94A3B8]">
              Cần thanh toán
            </span>
            <span className="w-7 h-7 rounded-lg bg-red-50 dark:bg-red-500/15 dark:border dark:border-red-500/30 text-[#B91C1C] dark:text-red-400 flex items-center justify-center shrink-0">
              <Wallet className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="mt-2 sm:mt-2.5 text-base sm:text-2xl font-bold font-mono text-stone-900 dark:text-[#F8FAFC] tabular-nums truncate">
            {formatVND(summary.totalDueAmount)}
          </p>
          <p className="mt-1 text-[11px] sm:text-xs text-stone-500 dark:text-[#94A3B8] tabular-nums">
            {summary.dueCount} khoản chưa hoàn thành
          </p>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] shadow-sm dark:shadow-xl dark:shadow-black/40 p-3.5 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] sm:text-xs font-medium text-stone-500 dark:text-[#94A3B8]">
              Hạn chót gần nhất
            </span>
            <span className="w-7 h-7 rounded-lg bg-amber-50 dark:bg-amber-500/15 dark:border dark:border-amber-500/30 text-[#D97706] dark:text-amber-400 flex items-center justify-center shrink-0">
              <CalendarClock className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="mt-2 sm:mt-2.5 text-base sm:text-lg font-bold text-stone-900 dark:text-[#F8FAFC] tabular-nums truncate">
            {summary.nearestDue
              ? formatDateVN(summary.nearestDue.campaign.dueDate)
              : 'Đã hoàn tất'}
          </p>
          <p className="mt-1 text-[11px] sm:text-xs text-stone-500 dark:text-[#94A3B8] truncate">
            {summary.nearestDue
              ? `${getCountdownLabel(summary.nearestDue.campaign.dueDate).text} · ${summary.nearestDue.campaign.title}`
              : 'Không có khoản đến hạn'}
          </p>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] shadow-sm dark:shadow-xl dark:shadow-black/40 p-3.5 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] sm:text-xs font-medium text-stone-500 dark:text-[#94A3B8]">
              Chờ đối soát
            </span>
            <span className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-500/15 dark:border dark:border-blue-500/30 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Clock className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="mt-2 sm:mt-2.5 text-lg sm:text-2xl font-bold font-mono text-stone-900 dark:text-[#F8FAFC] tabular-nums">
            {summary.pendingCount}
          </p>
          <p className="mt-1 text-[11px] sm:text-xs text-stone-500 dark:text-[#94A3B8] truncate">
            Biên lai đã gửi Ban điều hành
          </p>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] shadow-sm dark:shadow-xl dark:shadow-black/40 p-3.5 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] sm:text-xs font-medium text-stone-500 dark:text-[#94A3B8]">
              Đã xác nhận thu
            </span>
            <span className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 dark:border dark:border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <BadgeCheck className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="mt-2 sm:mt-2.5 text-base sm:text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400 tabular-nums truncate">
            {formatVND(summary.totalPaidAmount)}
          </p>
          <p className="mt-1 text-[11px] sm:text-xs text-stone-500 dark:text-[#94A3B8] tabular-nums truncate">
            {summary.paidCount} biên lai điện tử hợp lệ
          </p>
        </div>
      </div>

      {activeTab === 'due' ? (
        <div className="space-y-4">
          {campaignItems.length === 0 ? (
            <div className="rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] p-12 text-center shadow-sm dark:shadow-xl dark:shadow-black/40">
              <Receipt className="w-10 h-10 text-stone-400 dark:text-[#64748B] mx-auto mb-3" />
              <h3 className="text-base font-semibold text-stone-900 dark:text-[#F8FAFC]">
                Hiện chưa có đợt thu phí nào được phát hành
              </h3>
              <p className="mt-1 text-sm text-stone-500 dark:text-[#94A3B8]">
                Các khoản thu mới của Tổ dân phố 5 sẽ hiển thị tự động tại đây.
              </p>
            </div>
          ) : (
            campaignItems.map(({ campaign, amount, transaction, status }) => {
              const countdown = getCountdownLabel(campaign.dueDate);
              const isPaid = status === 'paid';

              if (isPaid) {
                return (
                  <article
                    key={campaign.id}
                    className="rounded-[14px] bg-gradient-to-r from-emerald-50/80 via-white to-white dark:from-emerald-950/25 dark:via-[#131926] dark:to-[#131926] border border-emerald-200/90 dark:border-emerald-500/30 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-sm dark:shadow-xl dark:shadow-black/40"
                  >
                    <div className="space-y-2 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                          <FileCheck2 className="w-3.5 h-3.5" />
                          Biên lai điện tử đã xác thực
                        </span>
                        {transaction?.id && (
                          <>
                            <span className="text-stone-300 dark:text-slate-700">·</span>
                            <span className="font-mono text-stone-500 dark:text-[#94A3B8]">
                              #{transaction.id.slice(-8).toUpperCase()}
                            </span>
                          </>
                        )}
                        {transaction?.verifiedAt && (
                          <>
                            <span className="text-stone-300 dark:text-slate-700">·</span>
                            <span className="text-stone-500 dark:text-[#94A3B8] tabular-nums">
                              Xác nhận lúc {formatDateTimeVN(transaction.verifiedAt)}
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="text-base sm:text-lg font-semibold text-stone-900 dark:text-[#F8FAFC]">
                        {campaign.title}
                      </h3>
                      <p className="text-sm text-stone-600 dark:text-[#94A3B8]">
                        {campaign.description}
                      </p>
                    </div>

                    <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between gap-3 pt-4 lg:pt-0 border-t lg:border-t-0 border-emerald-200/70 dark:border-emerald-500/20 shrink-0">
                      <div className="text-left lg:text-right">
                        <p className="text-xs text-stone-500 dark:text-[#94A3B8]">Đã thu</p>
                        <p className="text-xl font-bold font-mono text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {formatVND(amount)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <TransactionStatusTag status="paid" />
                        {transaction?.proofImageUrl && (
                          <button
                            type="button"
                            onClick={() => setLightboxImage(transaction.proofImageUrl || null)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-white dark:bg-[#0D121C] border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-500/15 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Xem biên lai điện tử
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              }

              return (
                <article
                  key={campaign.id}
                  className="rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-sm dark:shadow-xl dark:shadow-black/40"
                >
                  <div className="space-y-2 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-[#94A3B8]">
                      <span>
                        {campaign.calculationType === 'per_household'
                          ? `Cố định theo hộ (${formatVND(campaign.unitAmount)}/hộ)`
                          : `Theo nhân khẩu (${formatVND(campaign.unitAmount)} × ${memberCount} người)`}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">Hạn nộp: {formatDateVN(campaign.dueDate)}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-medium border border-transparent ${
                          countdown.tone === 'danger'
                            ? 'bg-rose-50 text-rose-700 dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/30'
                            : countdown.tone === 'warning'
                            ? 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30'
                            : 'bg-[#F8F7F4] text-stone-600 dark:bg-slate-800/70 dark:text-slate-300 dark:border-slate-700/80'
                        }`}
                      >
                        {countdown.text}
                      </span>
                    </div>
                    <h3 className="text-base sm:text-lg font-semibold text-stone-900 dark:text-[#F8FAFC]">
                      {campaign.title}
                    </h3>
                    <p className="text-sm text-stone-600 dark:text-[#94A3B8] leading-relaxed">
                      {campaign.description}
                    </p>
                    {status === 'rejected' && transaction?.rejectionReason && (
                      <div className="mt-2 p-3 rounded-xl bg-rose-50 dark:bg-red-500/10 border border-rose-200 dark:border-red-500/30 text-xs text-rose-700 dark:text-red-300">
                        <span className="font-semibold">Lý do cần bổ sung:</span>{' '}
                        {transaction.rejectionReason}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between gap-3 pt-4 lg:pt-0 border-t lg:border-t-0 border-stone-100 dark:border-slate-800/80 shrink-0">
                    <div className="text-left lg:text-right">
                      <p className="text-xs text-stone-500 dark:text-[#94A3B8]">Số tiền phải đóng</p>
                      <p className="text-xl font-bold font-mono text-stone-900 dark:text-[#F8FAFC] tabular-nums">
                        {formatVND(amount)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <TransactionStatusTag status={status} />
                      {(status === 'unpaid' || status === 'rejected') && (
                        <button
                          type="button"
                          onClick={() => openPayModal(campaign)}
                          className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-xl text-sm font-semibold bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#EF4444] text-white shadow-xs dark:shadow-lg dark:shadow-red-950/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <QrCode className="w-4 h-4" />
                          {status === 'rejected' ? 'Gửi lại minh chứng' : 'Thanh toán VietQR'}
                        </button>
                      )}
                      {status === 'pending' && transaction?.proofImageUrl && (
                        <button
                          type="button"
                          onClick={() => setLightboxImage(transaction.proofImageUrl || null)}
                          className="inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-xl text-xs font-medium border border-[#E7E5E4] dark:border-slate-700/80 dark:bg-[#0D121C] text-stone-700 dark:text-slate-300 hover:bg-[#F8F7F4] dark:hover:bg-slate-800/70 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Xem biên lai đã gửi
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      ) : (
        <div className="rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] shadow-sm dark:shadow-xl dark:shadow-black/40 overflow-hidden">
          <div className="p-4 border-b border-[#E7E5E4] dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-stone-900 dark:text-[#F8FAFC]">
              Nhật ký giao dịch của hộ {household.code}
            </h3>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-stone-400 dark:text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => {
                  setHistorySearch(e.target.value);
                  setHistoryPage(1);
                }}
                placeholder="Tìm theo tên khoản thu..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#0D121C] border border-[#E7E5E4] dark:border-slate-700/80 text-xs text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
              />
            </div>
          </div>

          {pagedHistory.length === 0 ? (
            <div className="p-10 text-center">
              <Receipt className="w-9 h-9 text-stone-400 dark:text-[#64748B] mx-auto mb-2.5" />
              <p className="text-sm text-stone-500 dark:text-[#94A3B8]">
                {historyTransactions.length === 0
                  ? 'Hộ gia đình chưa có giao dịch thanh toán nào.'
                  : 'Không tìm thấy giao dịch phù hợp.'}
              </p>
            </div>
          ) : (
            <>
              {/* Mobile Stacked History Cards */}
              <div className="md:hidden divide-y divide-stone-100 dark:divide-slate-800/80">
                {pagedHistory.map((tx) => {
                  const camp = campaigns.find((c) => c.id === tx.campaignId);
                  return (
                    <div key={tx.id} className="p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-stone-900 dark:text-[#F8FAFC]">
                            {camp?.title ?? 'Khoản thu Tổ dân phố'}
                          </p>
                          <p className="text-[11px] font-mono text-stone-500 dark:text-[#94A3B8] tabular-nums mt-0.5">
                            {formatDateTimeVN(tx.submittedAt || '')}
                          </p>
                        </div>
                        <div className="shrink-0">
                          <TransactionStatusTag status={tx.status} />
                        </div>
                      </div>

                      {tx.note && (
                        <p className="text-xs text-stone-500 dark:text-[#94A3B8]">
                          {tx.note}
                        </p>
                      )}

                      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-stone-100 dark:border-slate-800/80">
                        <span className="font-mono text-sm font-bold text-stone-900 dark:text-[#F8FAFC] tabular-nums">
                          {formatVND(tx.amount)}
                        </span>
                        {tx.proofImageUrl ? (
                          <button
                            type="button"
                            onClick={() => setLightboxImage(tx.proofImageUrl || null)}
                            className="inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-xl text-xs font-medium border border-[#E7E5E4] dark:border-slate-700/80 dark:bg-[#0D121C] text-stone-700 dark:text-slate-300 hover:bg-[#F8F7F4] dark:hover:bg-slate-800/70 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Xem ảnh
                          </button>
                        ) : (
                          <span className="text-xs text-stone-400 dark:text-[#64748B]">Không có ảnh</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop History Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E7E5E4] dark:border-slate-800/90 bg-[#F8F7F4] dark:bg-[#0D121C] text-xs font-medium text-stone-500 dark:text-[#94A3B8]">
                      <th className="py-3 px-4">Khoản thu</th>
                      <th className="py-3 px-4">Thời gian nộp</th>
                      <th className="py-3 px-4 text-right">Số tiền</th>
                      <th className="py-3 px-4">Trạng thái duyệt</th>
                      <th className="py-3 px-4 text-right">Biên lai</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 dark:divide-slate-800/80 text-sm">
                    {pagedHistory.map((tx) => {
                      const camp = campaigns.find((c) => c.id === tx.campaignId);
                      return (
                        <tr
                          key={tx.id}
                          className="hover:bg-[#F8F7F4] dark:hover:bg-slate-800/50 transition-colors"
                        >
                          <td className="py-3.5 px-4">
                            <p className="font-medium text-stone-900 dark:text-[#F8FAFC]">
                              {camp?.title ?? 'Khoản thu Tổ dân phố'}
                            </p>
                            {tx.note && (
                              <p className="text-xs text-stone-500 dark:text-[#94A3B8] mt-0.5">
                                {tx.note}
                              </p>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-stone-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                            {formatDateTimeVN(tx.submittedAt || '')}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono font-semibold text-stone-900 dark:text-[#F8FAFC] tabular-nums whitespace-nowrap">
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
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border border-[#E7E5E4] dark:border-slate-700/80 dark:bg-[#0D121C] text-stone-700 dark:text-slate-300 hover:bg-[#F8F7F4] dark:hover:bg-slate-800/70 whitespace-nowrap cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                Xem ảnh
                              </button>
                            ) : (
                              <span className="text-xs text-stone-400 dark:text-[#64748B]">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {totalHistoryPages > 1 && (
                <div className="px-4 py-3 border-t border-stone-100 dark:border-slate-800/80 dark:bg-[#0D121C] flex items-center justify-between text-xs text-stone-500 dark:text-[#94A3B8]">
                  <span className="tabular-nums">
                    Trang {safeHistoryPage} / {totalHistoryPages} ({historyTransactions.length} giao dịch)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={safeHistoryPage <= 1}
                      onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border border-[#E7E5E4] dark:border-slate-700/80 dark:bg-[#131926] text-stone-700 dark:text-slate-300 disabled:opacity-40 hover:bg-[#F8F7F4] dark:hover:bg-slate-800/70 cursor-pointer"
                      aria-label="Trang trước"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={safeHistoryPage >= totalHistoryPages}
                      onClick={() => setHistoryPage((p) => Math.min(totalHistoryPages, p + 1))}
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border border-[#E7E5E4] dark:border-slate-700/80 dark:bg-[#131926] text-stone-700 dark:text-slate-300 disabled:opacity-40 hover:bg-[#F8F7F4] dark:hover:bg-slate-800/70 cursor-pointer"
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
      )}

      {/* 2-Column Fintech VietQR Payment Modal */}
      <Modal
        open={Boolean(payingCampaign)}
        onClose={() => setPayingCampaign(null)}
        title={payingCampaign?.title || 'Thanh toán VietQR'}
        subtitle="Quét mã VietQR bên trái để chuyển khoản đúng số tiền, sau đó tải lên ảnh biên lai bên phải."
        maxWidthClass="max-w-3xl"
      >
        {payingCampaign && (
          <form onSubmit={handleSubmitProof} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              {/* Left Column: QR Payment Card + 1-Click Copy Controls */}
              <div className="rounded-[14px] bg-[#F8F7F4] dark:bg-[#0D121C] border border-[#E7E5E4] dark:border-slate-800/90 p-4 flex flex-col justify-between gap-4">
                <div className="flex flex-col items-center text-center">
                  <div className="w-full flex items-center justify-between text-xs mb-3">
                    <span className="font-semibold text-stone-700 dark:text-slate-200">
                      Mã chuyển khoản VietQR
                    </span>
                    <span className="font-mono font-bold text-[#B91C1C] dark:text-amber-400 tabular-nums">
                      {formatVND(payingAmount)}
                    </span>
                  </div>

                  {vietQrUrl && !qrFailed ? (
                    <img
                      src={vietQrUrl}
                      alt={`Mã VietQR thanh toán ${payingCampaign.title}`}
                      referrerPolicy="no-referrer"
                      onError={() => setQrFailed(true)}
                      className="w-52 h-auto rounded-xl bg-white p-2 border border-[#E7E5E4] shadow-xs"
                    />
                  ) : (
                    <div className="w-52 h-52 rounded-xl bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 flex flex-col items-center justify-center p-4">
                      <QrCode className="w-12 h-12 text-[#B91C1C] dark:text-amber-400 mb-2" />
                      <p className="text-xs font-medium text-stone-600 dark:text-slate-300">
                        {vietQrUrl
                          ? 'Chuyển khoản thủ công theo thông tin bên dưới'
                          : 'Chưa cấu hình tài khoản ngân hàng nhận phí. Vui lòng liên hệ Ban điều hành TDP 5.'}
                      </p>
                    </div>
                  )}
                </div>

                {/* Compact Bank Copy Details inside Left Card */}
                <div className="space-y-2 text-xs">
                  <div className="px-3 py-2 rounded-xl bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90">
                    <p className="text-[11px] text-stone-500 dark:text-[#94A3B8]">Ngân hàng thụ hưởng</p>
                    <p className="mt-0.5 font-semibold text-stone-900 dark:text-[#F8FAFC] truncate">
                      {activeBankId && activeAccountName
                        ? `${activeBankId} · ${activeAccountName}`
                        : 'Chưa cấu hình tài khoản'}
                    </p>
                  </div>

                  <div className="px-3 py-2 rounded-xl bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] text-stone-500 dark:text-[#94A3B8]">Số tài khoản</p>
                      <p className="font-mono font-semibold text-stone-900 dark:text-[#F8FAFC] tabular-nums truncate">
                        {activeAccountNo || '—'}
                      </p>
                    </div>
                    {activeAccountNo && (
                      <button
                        type="button"
                        onClick={() => handleCopy('account', activeAccountNo)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F8F7F4] dark:bg-[#0D121C] dark:border dark:border-slate-700/80 hover:bg-red-50 dark:hover:bg-slate-800/80 text-stone-700 dark:text-slate-200 font-medium shrink-0 cursor-pointer"
                      >
                        {copiedField === 'account' ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            <span>Đã chép</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy STK</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  <div className="px-3 py-2 rounded-xl bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] text-stone-500 dark:text-[#94A3B8]">
                        Nội dung chuyển khoản
                      </p>
                      <p className="font-mono font-semibold text-stone-900 dark:text-[#F8FAFC] break-all">
                        {transferContent}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy('content', transferContent)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F8F7F4] dark:bg-[#0D121C] dark:border dark:border-slate-700/80 hover:bg-red-50 dark:hover:bg-slate-800/80 text-stone-700 dark:text-slate-200 font-medium shrink-0 cursor-pointer"
                    >
                      {copiedField === 'content' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span>Đã chép</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy ND</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Column: Drag & Drop Receipt Upload & Preview */}
              <div className="flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-semibold text-stone-900 dark:text-[#F8FAFC]">
                      Ảnh minh chứng chuyển khoản <span className="text-rose-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => handleCopy('amount', String(payingAmount))}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#B91C1C] dark:text-amber-400 hover:underline cursor-pointer"
                    >
                      {copiedField === 'amount' ? (
                        <>
                          <Check className="w-3 h-3" /> Đã copy số tiền
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" /> Copy số tiền ({formatVND(payingAmount)})
                        </>
                      )}
                    </button>
                  </div>

                  <label
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    className={`flex flex-col items-center justify-center gap-2.5 p-6 rounded-[14px] border-2 border-dashed cursor-pointer transition-colors text-center ${
                      isDragging
                        ? 'border-[#B91C1C] bg-red-50/70 dark:bg-red-500/10'
                        : 'border-stone-300 dark:border-slate-700/80 bg-[#F8F7F4] dark:bg-[#0D121C] hover:border-[#B91C1C] dark:hover:border-red-500/60'
                    }`}
                  >
                    <div className="w-11 h-11 rounded-xl bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 flex items-center justify-center shadow-xs">
                      {compressing ? (
                        <Loader2 className="w-5 h-5 text-[#B91C1C] dark:text-amber-400 animate-spin" />
                      ) : (
                        <Upload className="w-5 h-5 text-[#B91C1C] dark:text-amber-400" />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-stone-800 dark:text-slate-200">
                        {compressing
                          ? 'Đang nén ảnh dưới 300KB...'
                          : proofFileName
                          ? `Đã chọn: ${proofFileName}`
                          : 'Kéo thả hoặc bấm để chọn ảnh biên lai'}
                      </p>
                      <p className="text-xs text-stone-400 dark:text-[#64748B] mt-1">
                        Hệ thống tự động nén Base64 dưới 300KB để lưu trực tiếp trên Firestore
                      </p>
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>

                  {proofPreview && (
                    <div className="rounded-xl border border-emerald-200 dark:border-emerald-500/30 p-3 bg-emerald-50/60 dark:bg-emerald-500/10 flex items-center gap-3.5">
                      <img
                        src={proofPreview}
                        alt="Xem trước biên lai"
                        className="w-16 h-20 object-cover rounded-lg border border-[#E7E5E4] dark:border-slate-700/80 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-stone-900 dark:text-[#F8FAFC] truncate">
                          {proofFileName}
                        </p>
                        <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-0.5 tabular-nums">
                          Đã nén tối ưu ({proofSizeKb} KB / 300 KB) · Sẵn sàng gửi
                        </p>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-stone-600 dark:text-[#94A3B8] mb-1.5">
                      Ghi chú thêm (không bắt buộc)
                    </label>
                    <input
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Ví dụ: Đã chuyển khoản từ tài khoản VCB..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
                    />
                  </div>
                </div>

                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-4 border-t border-[#E7E5E4] dark:border-slate-800/80">
                  <button
                    type="button"
                    onClick={() => setPayingCampaign(null)}
                    className="px-4 min-h-[44px] rounded-xl text-sm font-medium text-stone-700 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800/70 cursor-pointer"
                  >
                    Đóng
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || compressing}
                    className="inline-flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-xl text-sm font-semibold bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#EF4444] text-white disabled:opacity-60 cursor-pointer"
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    Gửi minh chứng xác nhận
                  </button>
                </div>
              </div>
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
