import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Landmark,
  Loader2,
  Plus,
  Receipt,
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

export const FeeManagementView: React.FC<FeeManagementViewProps> = ({
  campaigns,
  transactions,
  households,
  vietqrSettings,
  onToast,
}) => {
  const [activeTab, setActiveTab] = useState<'campaigns' | 'reconcile'>('campaigns');
  const [txFilter, setTxFilter] = useState<'all' | TransactionStatus>('pending');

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
    const sorted = [...transactions].sort((a, b) => {
      const timeA = a.submittedAt ? new Date(a.submittedAt).getTime() : 0;
      const timeB = b.submittedAt ? new Date(b.submittedAt).getTime() : 0;
      return timeB - timeA;
    });
    if (txFilter === 'all') return sorted;
    return sorted.filter((t) => t.status === txFilter);
  }, [transactions, txFilter]);

  const pendingCount = useMemo(
    () => transactions.filter((t) => t.status === 'pending').length,
    [transactions]
  );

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
      onToast('error', 'Vui lòng nhập đầy đủ mã ngân hàng, số tài khoản và tên chủ tài khoản.');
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
      onToast('success', `Đã xác nhận thu ${formatVND(tx.amount)} từ hộ ${tx.householdCode}.`);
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
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            Quản lý Thu phí & Xác nhận thanh toán
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Cấu hình tài khoản nhận quỹ, tạo đợt thu phí và đối soát biên lai chuyển khoản VietQR từ cư dân.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={openBankConfigModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            <Settings className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            Cấu hình tài khoản nhận phí
          </button>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Tạo khoản thu mới
          </button>
        </div>
      </div>

      {/* Current VietQR Receiving Account Summary */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <Landmark className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Tài khoản ngân hàng nhận phí VietQR hiện hành
            </p>
            {vietqrSettings?.bankId && vietqrSettings?.accountNo ? (
              <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="font-mono text-indigo-600 dark:text-indigo-400">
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
          className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0 self-start sm:self-center"
        >
          {vietqrSettings ? 'Thay đổi tài khoản' : 'Thiết lập ngay'}
        </button>
      </div>

      <div className="inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80">
        <button
          type="button"
          onClick={() => setActiveTab('campaigns')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
            activeTab === 'campaigns'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          Quản lý đợt thu phí ({campaigns.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('reconcile')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
            activeTab === 'reconcile'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          Đối soát & Xác nhận ({pendingCount} chờ duyệt)
        </button>
      </div>

      {activeTab === 'campaigns' ? (
        <div className="grid grid-cols-1 gap-4">
          {campaigns.length === 0 ? (
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-12 text-center space-y-3">
              <Wallet className="w-10 h-10 text-slate-400 mx-auto" />
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Chưa có đợt thu phí nào được phát hành
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Cấu hình tài khoản ngân hàng nhận phí và phát hành khoản thu đầu tiên để các hộ gia đình thanh toán qua VietQR.
              </p>
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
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
              const percent = households.length > 0 ? Math.round((progress.paidCount / totalHh) * 100) : 0;

              return (
                <div
                  key={camp.id}
                  className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="space-y-1.5 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span>
                          {camp.calculationType === 'per_household'
                            ? 'Cố định theo hộ'
                            : 'Tính theo đầu người'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono font-medium text-slate-700 dark:text-slate-300 tabular-nums">
                          Đơn giá: {formatVND(camp.unitAmount)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">Hạn nộp: {formatDateVN(camp.dueDate)}</span>
                      </div>
                      <h3 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
                        {camp.title}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                        {camp.description}
                      </p>
                    </div>

                    <div className="flex sm:flex-row lg:flex-col items-start lg:items-end justify-between gap-2 shrink-0">
                      <div className="lg:text-right">
                        <p className="text-xs text-slate-500 dark:text-slate-400">Tổng đã thực thu</p>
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
                          }}
                          className="text-xs font-medium text-amber-600 dark:text-amber-400 hover:underline"
                        >
                          {progress.pendingCount} giao dịch chờ đối soát
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="pt-2 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600 dark:text-slate-400">
                        Tiến độ hoàn thành:{' '}
                        <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                          {progress.paidCount}/{progress.totalHouseholds} hộ
                        </span>
                      </span>
                      <span className="font-mono font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                        {percent}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-indigo-600 dark:bg-indigo-500 rounded-full transition-all"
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
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 w-fit">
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
                onClick={() => setTxFilter(opt.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                  txFilter === opt.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {filteredTransactions.length === 0 ? (
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center">
              <Receipt className="w-9 h-9 text-slate-400 mx-auto mb-2.5" />
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Không có giao dịch nào trong trạng thái đã chọn.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredTransactions.map((tx) => {
                const camp = campaigns.find((c) => c.id === tx.campaignId);
                const busy = processingTxId === tx.id;
                return (
                  <div
                    key={tx.id}
                    className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-4 min-w-0">
                      {tx.proofImageUrl && (
                        <button
                          type="button"
                          onClick={() => setLightboxImage(tx.proofImageUrl || null)}
                          className="group relative w-16 h-20 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-50 shrink-0"
                          title="Phóng to ảnh biên lai"
                        >
                          <img
                            src={tx.proofImageUrl}
                            alt={`Biên lai ${tx.householdCode}`}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity">
                            <Eye className="w-4 h-4" />
                          </span>
                        </button>
                      )}

                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                            {tx.householdCode}
                          </span>
                          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {tx.headName}
                          </span>
                          <TransactionStatusTag status={tx.status} />
                        </div>
                        <p className="text-sm text-slate-700 dark:text-slate-300 font-medium">
                          {camp?.title ?? 'Khoản thu Tổ dân phố'}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                            {formatVND(tx.amount)}
                          </span>
                          <span className="tabular-nums">
                            Nộp lúc: {formatDateTimeVN(tx.submittedAt || '')}
                          </span>
                          {tx.note && <span>Ghi chú: {tx.note}</span>}
                        </div>
                        {tx.rejectionReason && (
                          <p className="text-xs text-rose-600 dark:text-rose-400">
                            Lý do từ chối: {tx.rejectionReason}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {tx.proofImageUrl && (
                        <button
                          type="button"
                          onClick={() => setLightboxImage(tx.proofImageUrl || null)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Phóng to biên lai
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
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 whitespace-nowrap disabled:opacity-60"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Từ chối
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleApproveTx(tx)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white whitespace-nowrap disabled:opacity-60"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Xác nhận đã thu
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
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
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Ngân hàng thụ hưởng
            </label>
            <select
              value={bankId}
              onChange={(e) => setBankId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Mã ngân hàng VietQR (ví dụ: BAB, NAB, VietCapitalBank...)
              </label>
              <input
                type="text"
                required
                value={customBankId}
                onChange={(e) => setCustomBankId(e.target.value)}
                placeholder="Nhập mã ngân hàng theo chuẩn VietQR"
                className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Số tài khoản nhận phí
            </label>
            <input
              type="text"
              required
              value={accountNo}
              onChange={(e) => setAccountNo(e.target.value)}
              placeholder="Nhập số tài khoản ngân hàng"
              className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Tên chủ tài khoản (viết hoa không dấu)
            </label>
            <input
              type="text"
              required
              value={accountName}
              onChange={(e) => setAccountName(e.target.value)}
              placeholder="BAN QUAN LY TO DAN PHO 5"
              className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setConfigOpen(false)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={savingConfig}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-60"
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
            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-800 dark:text-amber-200">
              Lưu ý: Bạn chưa cấu hình tài khoản ngân hàng nhận phí. Hãy thiết lập ở mục “Cấu hình tài khoản nhận phí” để cư dân có thể quét mã VietQR.
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Tên khoản thu
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Phí vệ sinh môi trường Quý I"
              className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Mô tả chi tiết
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mục đích thu và đối tượng áp dụng..."
              className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Hình thức tính
              </label>
              <select
                value={calculationType}
                onChange={(e) => setCalculationType(e.target.value as FeeCalculationType)}
                className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="per_household">Cố định theo hộ</option>
                <option value="per_person">Tính theo đầu người</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Đơn giá (VNĐ)
              </label>
              <input
                type="number"
                min={1000}
                step={1000}
                required
                value={unitAmount}
                onChange={(e) => setUnitAmount(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Hạn nộp
            </label>
            <input
              type="date"
              required
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={creating}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-60"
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
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Lý do từ chối
            </label>
            <textarea
              required
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Ví dụ: Ảnh biên lai bị mờ số tham chiếu hoặc chưa đủ số tiền..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setRejectingTx(null)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={processingTxId === rejectingTx?.id}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-60"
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
