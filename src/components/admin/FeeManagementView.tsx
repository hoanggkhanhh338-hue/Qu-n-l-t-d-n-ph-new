import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Landmark,
  Loader2,
  Plus,
  Receipt,
  Search,
  Settings,
  Wallet,
  XCircle,
} from 'lucide-react';
import {
  FeeCampaign,
  FeeCalculationType,
  Household,
  Transaction,
  TransactionStatus,
  VietQRSettings,
} from '@/src/types/models';
import { feeService } from '@/src/services/feeService';
import { formatDateTimeVN, formatDateVN, formatVND } from '@/src/utils/formatters';
import { exportToCsv } from '@/src/utils/exportCsv';
import { TransactionStatusTag } from '@/src/components/ui/StatusIndicator';
import { ImageLightbox, Modal } from '@/src/components/ui/Modal';

interface FeeManagementViewProps {
  campaigns: FeeCampaign[];
  transactions: Transaction[];
  households: Household[];
  vietqrSettings: VietQRSettings | null;
  onToast: (type: 'success' | 'error', message: string) => void;
}

const POPULAR_BANKS = [
  { id: 'MB', name: 'MB Bank (Quân đội)' },
  { id: 'VCB', name: 'Vietcombank' },
  { id: 'BIDV', name: 'BIDV' },
  { id: 'ICB', name: 'VietinBank' },
  { id: 'VBA', name: 'Agribank' },
  { id: 'TCB', name: 'Techcombank' },
  { id: 'ACB', name: 'ACB (Á Châu)' },
  { id: 'VPB', name: 'VPBank' },
  { id: 'TPB', name: 'TPBank' },
  { id: 'STB', name: 'Sacombank' },
  { id: 'HDB', name: 'HDBank' },
  { id: 'LPB', name: 'LPBank' },
  { id: 'MSB', name: 'MSB' },
  { id: 'VIB', name: 'VIB' },
  { id: 'SHB', name: 'SHB' },
  { id: 'OCB', name: 'OCB' },
];

const PAGE_SIZE = 10;

export const FeeManagementView: React.FC<FeeManagementViewProps> = ({
  campaigns,
  transactions,
  households,
  vietqrSettings,
  onToast,
}) => {
  const [activeTab, setActiveTab] = useState<'campaigns' | 'reconcile'>('campaigns');
  const [txFilter, setTxFilter] = useState<'all' | TransactionStatus>('pending');
  const [txSearch, setTxSearch] = useState('');
  const [txPage, setTxPage] = useState(1);

  // Create campaign modal
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('2026-12-31');
  const [calculationType, setCalculationType] = useState<FeeCalculationType>('per_household');
  const [unitAmount, setUnitAmount] = useState('100000');
  const [creating, setCreating] = useState(false);

  // VietQR settings modal
  const [configOpen, setConfigOpen] = useState(false);
  const [bankId, setBankId] = useState('MB');
  const [customBankId, setCustomBankId] = useState('');
  const [accountNo, setAccountNo] = useState('');
  const [accountName, setAccountName] = useState('');
  const [savingConfig, setSavingConfig] = useState(false);

  // Proof zoom lightbox
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  // Reject transaction modal
  const [rejectingTx, setRejectingTx] = useState<Transaction | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [processingTxId, setProcessingTxId] = useState<string | null>(null);

  const filteredTransactions = useMemo(() => {
    const q = txSearch.trim().toLowerCase();
    const sorted = [...transactions].sort((a, b) => {
      const timeA = a.submittedAt ? new Date(a.submittedAt).getTime() : 0;
      const timeB = b.submittedAt ? new Date(b.submittedAt).getTime() : 0;
      return timeB - timeA;
    });
    return sorted.filter((t) => {
      if (txFilter !== 'all' && t.status !== txFilter) return false;
      if (!q) return true;
      const camp = campaigns.find((c) => c.id === t.campaignId);
      return (
        t.householdCode.toLowerCase().includes(q) ||
        t.headName.toLowerCase().includes(q) ||
        (camp?.title.toLowerCase().includes(q) ?? false) ||
        (t.note?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [transactions, txFilter, txSearch, campaigns]);

  const totalTxPages = Math.max(1, Math.ceil(filteredTransactions.length / PAGE_SIZE));
  const safeTxPage = Math.min(txPage, totalTxPages);
  const paginatedTransactions = useMemo(() => {
    const start = (safeTxPage - 1) * PAGE_SIZE;
    return filteredTransactions.slice(start, start + PAGE_SIZE);
  }, [filteredTransactions, safeTxPage]);

  const pendingCount = useMemo(
    () => transactions.filter((t) => t.status === 'pending').length,
    [transactions]
  );

  const handleExportFeesCsv = () => {
    const campMap = new Map(campaigns.map((c) => [c.id, c]));
    exportToCsv(
      `bao_cao_thu_phi_tdp5_${new Date().toISOString().slice(0, 10)}.csv`,
      ['Mã hộ', 'Chủ hộ', 'Khoản thu', 'Số tiền (VNĐ)', 'Trạng thái', 'Thời gian nộp', 'Ghi chú'],
      filteredTransactions.map((tx) => {
        const statusLabel =
          tx.status === 'paid'
            ? 'Đã thanh toán'
            : tx.status === 'pending'
            ? 'Chờ xác nhận'
            : tx.status === 'rejected'
            ? 'Từ chối'
            : 'Chưa thanh toán';
        return [
          tx.householdCode,
          tx.headName,
          campMap.get(tx.campaignId)?.title || 'Khoản thu Tổ dân phố',
          tx.amount,
          statusLabel,
          formatDateTimeVN(tx.submittedAt || ''),
          tx.note || tx.rejectionReason || '',
        ];
      })
    );
    onToast('success', `Đã xuất báo cáo CSV gồm ${filteredTransactions.length} giao dịch.`);
  };

  const openBankConfigModal = () => {
    const currentBank = vietqrSettings?.bankId || 'MB';
    const isPopular = POPULAR_BANKS.some((b) => b.id === currentBank);
    setBankId(isPopular ? currentBank : 'OTHER');
    setCustomBankId(isPopular ? '' : currentBank);
    setAccountNo(vietqrSettings?.accountNo || '');
    setAccountName(vietqrSettings?.accountName || '');
    setConfigOpen(true);
  };

  const handleSaveBankConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedBankId = (bankId === 'OTHER' ? customBankId : bankId).trim().toUpperCase();
    if (!resolvedBankId || !accountNo.trim() || !accountName.trim()) {
      onToast(
        'error',
        'Vui lòng nhập đầy đủ mã ngân hàng, số tài khoản và tên chủ tài khoản.'
      );
      return;
    }

    setSavingConfig(true);
    try {
      await feeService.saveVietQRSettings({
        bankId: resolvedBankId,
        accountNo: accountNo.trim(),
        accountName: accountName.trim().toUpperCase(),
      });
      setConfigOpen(false);
      onToast('success', 'Đã lưu cấu hình tài khoản nhận phí VietQR lên hệ thống.');
    } catch {
      onToast('error', 'Không thể lưu cấu hình tài khoản nhận phí.');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(unitAmount);
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      onToast('error', 'Đơn giá phải lớn hơn 0 đồng.');
      return;
    }

    setCreating(true);
    try {
      await feeService.createCampaign({
        title: title.trim(),
        description: description.trim(),
        dueDate,
        calculationType,
        unitAmount: numericAmount,
        bankId: vietqrSettings?.bankId || '',
        accountNo: vietqrSettings?.accountNo || '',
        accountName: vietqrSettings?.accountName || '',
      });

      setCreateOpen(false);
      setTitle('');
      setDescription('');
      setUnitAmount('100000');
      onToast('success', 'Đã phát hành khoản thu mới tới toàn bộ hộ dân.');
    } catch {
      onToast('error', 'Không thể tạo khoản thu mới.');
    } finally {
      setCreating(false);
    }
  };

  const handleApproveTx = async (tx: Transaction) => {
    setProcessingTxId(tx.id);
    try {
      await feeService.approveTransaction(tx.id);
      onToast(
        'success',
        `Đã xác nhận thu ${formatVND(tx.amount)} từ hộ ${tx.householdCode}.`
      );
    } catch {
      onToast('error', 'Không thể xác nhận giao dịch.');
    } finally {
      setProcessingTxId(null);
    }
  };

  const handleRejectTxSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectingTx) return;
    setProcessingTxId(rejectingTx.id);
    try {
      await feeService.rejectTransaction(rejectingTx.id, rejectReason);
      onToast('success', `Đã từ chối giao dịch của hộ ${rejectingTx.householdCode}.`);
      setRejectingTx(null);
      setRejectReason('');
    } catch {
      onToast('error', 'Không thể cập nhật trạng thái từ chối.');
    } finally {
      setProcessingTxId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-[#F8FAFC] tracking-tight">
            Quản lý Thu phí & Đối soát VietQR
          </h2>
          <p className="mt-1 text-sm text-stone-500 dark:text-[#94A3B8]">
            Cấu hình tài khoản nhận quỹ, phát hành đợt thu và phê duyệt biên lai chuyển khoản từ cư dân.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportFeesCsv}
            className="flex-1 sm:flex-none min-h-[44px] inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium border border-[#E7E5E4] dark:border-slate-700/80 bg-white dark:bg-[#131926] hover:bg-[#F8F7F4] dark:hover:bg-slate-800/70 text-stone-700 dark:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4 text-stone-500 dark:text-[#94A3B8]" />
            Xuất CSV
          </button>

          <button
            type="button"
            onClick={openBankConfigModal}
            className="flex-1 sm:flex-none min-h-[44px] inline-flex items-center justify-center gap-2 px-3.5 sm:px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium border border-[#E7E5E4] dark:border-slate-700/80 bg-white dark:bg-[#131926] hover:bg-[#F8F7F4] dark:hover:bg-slate-800/70 text-stone-700 dark:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Settings className="w-4 h-4 text-[#D97706] dark:text-amber-400" />
            Cấu hình VietQR
          </button>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#EF4444] dark:shadow-lg dark:shadow-red-950/50 text-white shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Tạo khoản thu mới
          </button>
        </div>
      </div>

      {/* Current VietQR Receiving Account Summary */}
      <div className="rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 p-4 sm:p-5 shadow-sm dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] dark:shadow-xl dark:shadow-black/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-transparent dark:border-amber-500/30 text-[#D97706] dark:text-amber-400 flex items-center justify-center shrink-0">
            <Landmark className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-stone-500 dark:text-[#94A3B8]">
              Tài khoản ngân hàng nhận phí VietQR hiện hành
            </p>
            {vietqrSettings?.bankId && vietqrSettings?.accountNo ? (
              <p className="mt-1 text-sm font-semibold text-stone-900 dark:text-[#F8FAFC] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="font-mono text-[#B91C1C] dark:text-amber-400">
                  {vietqrSettings.bankId}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{vietqrSettings.accountNo}</span>
                <span aria-hidden="true">·</span>
                <span>{vietqrSettings.accountName}</span>
              </p>
            ) : (
              <p className="mt-1 text-sm text-amber-600 dark:text-amber-400 font-medium">
                Chưa cấu hình tài khoản ngân hàng nhận phí. Vui lòng thiết lập để cư dân quét mã VietQR.
              </p>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={openBankConfigModal}
          className="text-xs font-medium text-[#B91C1C] dark:text-amber-400 hover:underline whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
        >
          {vietqrSettings ? 'Thay đổi tài khoản' : 'Thiết lập ngay'}
        </button>
      </div>

      {/* Mode Tabs */}
      <div className="grid grid-cols-2 sm:inline-flex p-1 rounded-xl bg-stone-200/70 dark:bg-[#0D121C] border border-transparent dark:border-slate-800/80 w-full sm:w-auto">
        <button
          type="button"
          onClick={() => setActiveTab('campaigns')}
          className={`min-h-[40px] px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer truncate ${
            activeTab === 'campaigns'
              ? 'bg-white dark:bg-[#131926] text-[#991B1B] dark:text-amber-400 shadow-xs'
              : 'text-stone-600 dark:text-[#94A3B8] hover:text-stone-900 dark:hover:text-[#F8FAFC]'
          }`}
        >
          Đợt thu phí ({campaigns.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('reconcile')}
          className={`min-h-[40px] px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer truncate ${
            activeTab === 'reconcile'
              ? 'bg-white dark:bg-[#131926] text-[#991B1B] dark:text-amber-400 shadow-xs'
              : 'text-stone-600 dark:text-[#94A3B8] hover:text-stone-900 dark:hover:text-[#F8FAFC]'
          }`}
        >
          Đối soát ({pendingCount} chờ)
        </button>
      </div>

      {activeTab === 'campaigns' ? (
        <div className="grid grid-cols-1 gap-4">
          {campaigns.length === 0 ? (
            <div className="rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] p-12 text-center space-y-3 shadow-sm dark:shadow-xl dark:shadow-black/40">
              <Wallet className="w-10 h-10 text-stone-400 dark:text-[#64748B] mx-auto" />
              <h3 className="text-base font-semibold text-stone-900 dark:text-[#F8FAFC]">
                Chưa có đợt thu phí nào được phát hành
              </h3>
              <p className="text-sm text-stone-500 dark:text-[#94A3B8] max-w-md mx-auto">
                Cấu hình tài khoản ngân hàng nhận phí và phát hành khoản thu đầu tiên để các hộ gia đình thanh toán qua VietQR.
              </p>
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#EF4444] text-white transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Tạo khoản thu đầu tiên
              </button>
            </div>
          ) : (
            campaigns.map((camp) => {
              const progress = feeService.getCampaignProgress(
                camp.id,
                households,
                transactions
              );
              const totalHh = Math.max(households.length, 1);
              const percent =
                households.length > 0 ? Math.round((progress.paidCount / totalHh) * 100) : 0;

              return (
                <div
                  key={camp.id}
                  className="rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] p-5 sm:p-6 shadow-sm dark:shadow-xl dark:shadow-black/40 space-y-4"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="space-y-1.5 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-[#94A3B8]">
                        <span>
                          {camp.calculationType === 'per_household'
                            ? 'Cố định theo hộ'
                            : 'Tính theo đầu người'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono font-medium text-stone-700 dark:text-slate-300 tabular-nums">
                          Đơn giá: {formatVND(camp.unitAmount)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">Hạn nộp: {formatDateVN(camp.dueDate)}</span>
                      </div>
                      <h3 className="text-base sm:text-lg font-semibold text-stone-900 dark:text-[#F8FAFC]">
                        {camp.title}
                      </h3>
                      <p className="text-sm text-stone-600 dark:text-[#94A3B8] leading-relaxed">
                        {camp.description}
                      </p>
                    </div>

                    <div className="flex sm:flex-row lg:flex-col items-start lg:items-end justify-between gap-2 shrink-0">
                      <div className="lg:text-right">
                        <p className="text-xs text-stone-500 dark:text-[#94A3B8]">Tổng đã thực thu</p>
                        <p className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {formatVND(progress.collectedAmount)}
                        </p>
                      </div>
                      {progress.pendingCount > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('reconcile');
                            setTxFilter('pending');
                            setTxPage(1);
                          }}
                          className="text-xs font-medium text-[#D97706] dark:text-amber-400 hover:underline cursor-pointer"
                        >
                          {progress.pendingCount} giao dịch chờ đối soát
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="pt-2 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-stone-600 dark:text-[#94A3B8]">
                        Tiến độ hoàn thành:{' '}
                        <span className="font-mono font-semibold text-stone-900 dark:text-[#F8FAFC] tabular-nums">
                          {progress.paidCount}/{progress.totalHouseholds} hộ
                        </span>
                      </span>
                      <span className="font-mono font-semibold text-stone-700 dark:text-slate-300 tabular-nums">
                        {percent}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-stone-100 dark:bg-[#1E293B] overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#B91C1C] to-[#D97706] rounded-full transition-all"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-stone-200/70 dark:bg-[#0D121C] border border-transparent dark:border-slate-800/80 max-w-full overflow-x-auto scrollbar-thin">
              {(
                [
                  { id: 'pending', label: 'Chờ xác nhận' },
                  { id: 'paid', label: 'Đã xác nhận' },
                  { id: 'rejected', label: 'Từ chối' },
                  { id: 'all', label: 'Tất cả' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setTxFilter(opt.id);
                    setTxPage(1);
                  }}
                  className={`min-h-[36px] px-3 sm:px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer shrink-0 ${
                    txFilter === opt.id
                      ? 'bg-white dark:bg-[#131926] text-[#991B1B] dark:text-amber-400 shadow-xs dark:border dark:border-slate-700/80'
                      : 'text-stone-600 dark:text-[#94A3B8] hover:text-stone-900 dark:hover:text-[#F8FAFC]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="w-4 h-4 text-stone-400 dark:text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={txSearch}
                onChange={(e) => {
                  setTxSearch(e.target.value);
                  setTxPage(1);
                }}
                placeholder="Tìm mã hộ, chủ hộ, khoản thu..."
                className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-white dark:bg-[#0D121C] border border-[#E7E5E4] dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
              />
            </div>
          </div>

          <div className="rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] shadow-sm dark:shadow-xl dark:shadow-black/40 overflow-hidden">
            {filteredTransactions.length === 0 ? (
              <div className="p-10 text-center">
                <Receipt className="w-9 h-9 text-stone-400 dark:text-[#64748B] mx-auto mb-2.5" />
                <p className="text-sm text-stone-500 dark:text-[#94A3B8]">
                  Không có giao dịch nào phù hợp trong bộ lọc đã chọn.
                </p>
              </div>
            ) : (
              <>
                {/* Mobile Stacked Cards (< 768px) */}
                <div className="md:hidden divide-y divide-stone-100 dark:divide-slate-800/80">
                  {paginatedTransactions.map((tx) => {
                    const camp = campaigns.find((c) => c.id === tx.campaignId);
                    const busy = processingTxId === tx.id;
                    return (
                      <div key={tx.id} className="p-4 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono text-xs font-bold text-[#B91C1C] dark:text-red-400 bg-red-50 dark:bg-red-500/15 border border-red-200/70 dark:border-red-500/30 px-2 py-0.5 rounded-md tabular-nums">
                                {tx.householdCode}
                              </span>
                              <span className="text-sm font-semibold text-stone-900 dark:text-[#F8FAFC] truncate">
                                {tx.headName}
                              </span>
                            </div>
                            <p className="mt-1 text-xs font-medium text-stone-700 dark:text-slate-300">
                              {camp?.title ?? 'Khoản thu Tổ dân phố'}
                            </p>
                          </div>
                          <TransactionStatusTag status={tx.status} />
                        </div>

                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="text-stone-500 dark:text-[#94A3B8] tabular-nums">
                            {formatDateTimeVN(tx.submittedAt || '')}
                          </span>
                          <span className="font-mono text-sm font-bold text-stone-900 dark:text-[#F8FAFC] tabular-nums">
                            {formatVND(tx.amount)}
                          </span>
                        </div>

                        {tx.note && (
                          <p className="text-xs text-stone-500 dark:text-[#94A3B8] bg-[#F8F7F4] dark:bg-[#0D121C] border border-transparent dark:border-slate-800/80 px-2.5 py-1.5 rounded-lg">
                            {tx.note}
                          </p>
                        )}
                        {tx.rejectionReason && (
                          <p className="text-xs text-rose-600 dark:text-red-400">
                            Lý do: {tx.rejectionReason}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {tx.proofImageUrl && (
                            <button
                              type="button"
                              onClick={() => setLightboxImage(tx.proofImageUrl || null)}
                              className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[#E7E5E4] dark:border-slate-700/80 bg-white dark:bg-[#0D121C] text-stone-700 dark:text-slate-300 hover:dark:bg-slate-800/70"
                            >
                              <Eye className="w-4 h-4" />
                              Xem biên lai
                            </button>
                          )}
                          {tx.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => {
                                  setRejectingTx(tx);
                                  setRejectReason('');
                                }}
                                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-rose-200 dark:border-red-500/30 dark:bg-red-500/10 text-rose-600 dark:text-red-400 disabled:opacity-60"
                              >
                                <XCircle className="w-4 h-4" />
                                Từ chối
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleApproveTx(tx)}
                                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-60"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                                Duyệt
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop Table (md+) */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E7E5E4] dark:border-slate-800/90 bg-[#F8F7F4] dark:bg-[#0D121C] text-xs font-medium text-stone-500 dark:text-[#94A3B8]">
                        <th className="py-3 px-4">Hộ gia đình</th>
                        <th className="py-3 px-4">Khoản thu</th>
                        <th className="py-3 px-4 text-right">Số tiền</th>
                        <th className="py-3 px-4">Thời gian nộp</th>
                        <th className="py-3 px-4">Trạng thái</th>
                        <th className="py-3 px-4 text-right">Đối soát</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 dark:divide-slate-800/80 text-sm">
                      {paginatedTransactions.map((tx) => {
                        const camp = campaigns.find((c) => c.id === tx.campaignId);
                        const busy = processingTxId === tx.id;
                        return (
                          <tr
                            key={tx.id}
                            className="hover:bg-[#F8F7F4] dark:hover:bg-slate-800/50 transition-colors"
                          >
                            <td className="py-3 px-4 whitespace-nowrap">
                              <p className="font-mono font-semibold text-[#B91C1C] dark:text-amber-400 tabular-nums">
                                {tx.householdCode}
                              </p>
                              <p className="text-xs text-stone-600 dark:text-slate-300">
                                {tx.headName}
                              </p>
                            </td>
                            <td className="py-3 px-4 max-w-xs">
                              <p className="font-medium text-stone-900 dark:text-[#F8FAFC] truncate">
                                {camp?.title ?? 'Khoản thu Tổ dân phố'}
                              </p>
                              {tx.note && (
                                <p className="text-xs text-stone-500 dark:text-[#94A3B8] truncate">
                                  {tx.note}
                                </p>
                              )}
                              {tx.rejectionReason && (
                                <p className="text-xs text-rose-600 dark:text-red-400 truncate">
                                  Lý do: {tx.rejectionReason}
                                </p>
                              )}
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-semibold text-stone-900 dark:text-[#F8FAFC] tabular-nums whitespace-nowrap">
                              {formatVND(tx.amount)}
                            </td>
                            <td className="py-3 px-4 text-xs text-stone-500 dark:text-[#94A3B8] tabular-nums whitespace-nowrap">
                              {formatDateTimeVN(tx.submittedAt || '')}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <TransactionStatusTag status={tx.status} />
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                {tx.proofImageUrl && (
                                  <button
                                    type="button"
                                    onClick={() => setLightboxImage(tx.proofImageUrl || null)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-[#E7E5E4] dark:border-slate-700/80 bg-white dark:bg-[#0D121C] text-stone-700 dark:text-slate-300 hover:bg-[#F8F7F4] dark:hover:bg-slate-800/70 cursor-pointer"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    Biên lai
                                  </button>
                                )}
                                {tx.status === 'pending' && (
                                  <>
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => {
                                        setRejectingTx(tx);
                                        setRejectReason('');
                                      }}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-rose-200 dark:border-red-500/30 text-rose-600 dark:text-red-400 hover:bg-rose-50 dark:hover:bg-red-500/15 disabled:opacity-60 cursor-pointer"
                                    >
                                      <XCircle className="w-3.5 h-3.5" />
                                      Từ chối
                                    </button>
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => handleApproveTx(tx)}
                                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-60 cursor-pointer"
                                    >
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      Duyệt
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {totalTxPages > 1 && (
                  <div className="px-4 py-3 border-t border-[#E7E5E4] dark:border-slate-800/90 bg-[#F8F7F4] dark:bg-[#0D121C] flex items-center justify-between text-xs text-stone-500 dark:text-[#94A3B8]">
                    <span className="tabular-nums">
                      Trang {safeTxPage} / {totalTxPages} ({filteredTransactions.length} giao dịch)
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={safeTxPage <= 1}
                        onClick={() => setTxPage((p) => Math.max(1, p - 1))}
                        className="p-1.5 rounded-lg border border-[#E7E5E4] dark:border-slate-700/80 bg-white dark:bg-[#131926] dark:text-[#F8FAFC] disabled:opacity-40 hover:bg-[#F8F7F4] dark:hover:bg-slate-800/70 cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={safeTxPage >= totalTxPages}
                        onClick={() => setTxPage((p) => Math.min(totalTxPages, p + 1))}
                        className="p-1.5 rounded-lg border border-[#E7E5E4] dark:border-slate-700/80 bg-white dark:bg-[#131926] dark:text-[#F8FAFC] disabled:opacity-40 hover:bg-[#F8F7F4] dark:hover:bg-slate-800/70 cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* VietQR Bank Configuration Modal */}
      <Modal
        open={configOpen}
        onClose={() => setConfigOpen(false)}
        title="Cấu hình tài khoản nhận phí VietQR"
        subtitle="Thông tin này được lưu tại Firestore (settings/vietqr) để tự động tạo mã QR cho cư dân."
      >
        <form onSubmit={handleSaveBankConfig} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
              Ngân hàng thụ hưởng
            </label>
            <select
              value={bankId}
              onChange={(e) => setBankId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
            >
              {POPULAR_BANKS.map((bank) => (
                <option key={bank.id} value={bank.id}>
                  {bank.id} - {bank.name}
                </option>
              ))}
              <option value="OTHER">Ngân hàng khác (nhập mã VietQR)</option>
            </select>
          </div>

          {bankId === 'OTHER' && (
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
                Mã ngân hàng VietQR (ví dụ: BAB, NAB, VietCapitalBank...)
              </label>
              <input
                type="text"
                required
                value={customBankId}
                onChange={(e) => setCustomBankId(e.target.value)}
                placeholder="Nhập mã ngân hàng theo chuẩn VietQR"
                className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
              Số tài khoản nhận phí
            </label>
            <input
              type="text"
              required
              value={accountNo}
              onChange={(e) => setAccountNo(e.target.value)}
              placeholder="Nhập số tài khoản ngân hàng"
              className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
              Tên chủ tài khoản (viết hoa không dấu)
            </label>
            <input
              type="text"
              required
              value={accountName}
              onChange={(e) => setAccountName(e.target.value)}
              placeholder="BAN QUAN LY TO DAN PHO 5"
              className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] uppercase focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setConfigOpen(false)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-stone-700 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800/70 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={savingConfig}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#EF4444] text-white disabled:opacity-60 cursor-pointer"
            >
              {savingConfig && <Loader2 className="w-4 h-4 animate-spin" />}
              Lưu cấu hình
            </button>
          </div>
        </form>
      </Modal>

      {/* Create Campaign Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tạo khoản thu mới"
        subtitle="Thiết lập đợt thu phí và tự động sinh mã VietQR cho từng hộ gia đình."
      >
        <form onSubmit={handleCreateCampaign} className="space-y-4">
          {!vietqrSettings?.accountNo && (
            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-xs text-amber-800 dark:text-amber-300">
              Lưu ý: Bạn chưa cấu hình tài khoản ngân hàng nhận phí. Hãy thiết lập ở mục “Cấu hình tài khoản nhận phí” để cư dân có thể quét mã VietQR.
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1">
              Tên khoản thu
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Phí vệ sinh môi trường Quý I"
              className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1">
              Mô tả chi tiết
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mục đích thu và đối tượng áp dụng..."
              className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1">
                Hình thức tính
              </label>
              <select
                value={calculationType}
                onChange={(e) => setCalculationType(e.target.value as FeeCalculationType)}
                className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
              >
                <option value="per_household">Cố định theo hộ</option>
                <option value="per_person">Tính theo đầu người</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1">
                Đơn giá (VNĐ)
              </label>
              <input
                type="number"
                min={1000}
                step={1000}
                required
                value={unitAmount}
                onChange={(e) => setUnitAmount(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1">
              Hạn nộp
            </label>
            <input
              type="date"
              required
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-stone-700 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800/70 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={creating}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#EF4444] text-white disabled:opacity-60 cursor-pointer"
            >
              {creating ? 'Đang tạo...' : 'Phát hành khoản thu'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Reject Transaction Modal */}
      <Modal
        open={Boolean(rejectingTx)}
        onClose={() => setRejectingTx(null)}
        title={`Từ chối biên lai hộ ${rejectingTx?.householdCode || ''}`}
        subtitle="Yêu cầu cư dân kiểm tra và gửi lại ảnh minh chứng hợp lệ."
      >
        <form onSubmit={handleRejectTxSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
              Lý do từ chối
            </label>
            <textarea
              required
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Ví dụ: Ảnh biên lai bị mờ số tham chiếu hoặc chưa đủ số tiền..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setRejectingTx(null)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-stone-700 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800/70 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={processingTxId === rejectingTx?.id}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-60 cursor-pointer"
            >
              Xác nhận từ chối
            </button>
          </div>
        </form>
      </Modal>

      <ImageLightbox
        imageUrl={lightboxImage}
        title="Biên lai chuyển khoản cư dân"
        onClose={() => setLightboxImage(null)}
      />
    </div>
  );
};
