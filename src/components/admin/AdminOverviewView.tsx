import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Download,
  FileBadge2,
  Home,
  Loader2,
  Megaphone,
  MessageSquareText,
  RefreshCw,
  ShieldCheck,
  Siren,
  Sparkles,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import {
  AdminServiceRequest,
  AnnouncementCategory,
  EmergencyAlert,
  FeeCampaign,
  Feedback,
  Household,
  Member,
  MemberResidencyStatus,
  Transaction,
} from '@/src/types/models';
import { feeService } from '@/src/services/feeService';
import { adminAiService } from '@/src/services/adminAiService';
import { formatDateTimeVN, formatVND } from '@/src/utils/formatters';
import { exportToCsv } from '@/src/utils/exportCsv';
import { Modal } from '@/src/components/ui/Modal';
import { AdminAnalyticsCharts } from '@/src/components/admin/AdminAnalyticsCharts';

interface AdminOverviewViewProps {
  households: Household[];
  members: Member[];
  campaigns: FeeCampaign[];
  transactions: Transaction[];
  feedbacks: Feedback[];
  serviceRequests: AdminServiceRequest[];
  emergencies: EmergencyAlert[];
  pendingUsersCount: number;
  onNavigate: (tabId: string) => void;
  onPublishReportAsAnnouncement?: (draft: {
    title: string;
    category: AnnouncementCategory;
    content: string;
  }) => void;
  onToast: (type: 'success' | 'error', message: string) => void;
}

export const AdminOverviewView: React.FC<AdminOverviewViewProps> = ({
  households,
  members,
  campaigns,
  transactions,
  feedbacks,
  serviceRequests,
  emergencies,
  pendingUsersCount,
  onNavigate,
  onPublishReportAsAnnouncement,
  onToast,
}) => {
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [generatingReport, setGeneratingReport] = useState(false);
  const [reportText, setReportText] = useState('');
  const [reportSource, setReportSource] = useState<'gemini' | 'template' | null>(null);
  const [copiedReport, setCopiedReport] = useState(false);

  const stats = useMemo(() => {
    const householdMap = new Map(households.map((h) => [h.id, h]));
    const totalHouseholds = households.length;
    const hhPermanent = households.filter((h) => h.residencyType === 'Thường trú').length;
    const hhTemporary = households.filter((h) => h.residencyType === 'Tạm trú').length;
    const hhPermPct =
      totalHouseholds > 0 ? Math.round((hhPermanent / totalHouseholds) * 100) : 0;

    const totalMembers = members.length;
    const vneidLv2 = members.filter((m) => m.vneidStatus === 'Đã định danh mức 2').length;
    const vneidLv1 = members.filter((m) => m.vneidStatus === 'Đã định danh mức 1').length;
    const vneidRate = totalMembers > 0 ? Math.round((vneidLv2 / totalMembers) * 100) : 0;

    let memPermanent = 0;
    let memTemporary = 0;
    let memAbsent = 0;
    for (const m of members) {
      const hh = householdMap.get(m.householdId);
      const status: MemberResidencyStatus =
        m.residencyStatus ?? (hh?.residencyType === 'Tạm trú' ? 'Tạm trú' : 'Thường trú');
      if (status === 'Tạm trú') memTemporary += 1;
      else if (status === 'Tạm vắng') memAbsent += 1;
      else memPermanent += 1;
    }

    const totalExpectedTx = campaigns.length * households.length;
    let totalPaidTx = 0;
    let totalCollectedVnd = 0;
    const campaignSummaries: Array<{
      title: string;
      collectedVnd: number;
      paidCount: number;
      totalHouseholds: number;
    }> = [];
    for (const camp of campaigns) {
      const p = feeService.getCampaignProgress(camp.id, households, transactions);
      totalPaidTx += p.paidCount;
      totalCollectedVnd += p.collectedAmount;
      campaignSummaries.push({
        title: camp.title,
        collectedVnd: p.collectedAmount,
        paidCount: p.paidCount,
        totalHouseholds: p.totalHouseholds,
      });
    }
    const feeCompletionRate =
      totalExpectedTx > 0 ? Math.round((totalPaidTx / totalExpectedTx) * 100) : 0;

    const pendingTxCount = transactions.filter((t) => t.status === 'pending').length;
    const unpaidHouseholdsCount = Math.max(0, totalExpectedTx - totalPaidTx - pendingTxCount);
    const pendingFeedbackCount = feedbacks.filter((f) => f.status === 'pending').length;
    const processingFeedbackCount = feedbacks.filter((f) => f.status === 'processing').length;
    const resolvedFeedbackCount = feedbacks.filter((f) => f.status === 'resolved').length;
    const pendingServiceCount = serviceRequests.filter(
      (r) => r.status === 'pending' || r.status === 'processing'
    ).length;
    const activeEmergencyCount = emergencies.filter((e) => e.status === 'active').length;
    const coordinatingEmergencyCount = emergencies.filter(
      (e) => e.status === 'coordinating'
    ).length;
    const resolvedEmergencyCount = emergencies.filter((e) => e.status === 'resolved').length;

    return {
      totalHouseholds,
      hhPermanent,
      hhTemporary,
      hhPermPct,
      totalMembers,
      memPermanent,
      memTemporary,
      memAbsent,
      vneidLv2,
      vneidLv1,
      vneidRate,
      totalCollectedVnd,
      feeCompletionRate,
      totalPaidTx,
      totalExpectedTx,
      unpaidHouseholdsCount,
      pendingTxCount,
      campaignSummaries,
      pendingFeedbackCount,
      processingFeedbackCount,
      resolvedFeedbackCount,
      pendingServiceCount,
      activeEmergencyCount,
      coordinatingEmergencyCount,
      resolvedEmergencyCount,
    };
  }, [households, members, campaigns, transactions, feedbacks, serviceRequests, emergencies]);

  const handleGenerateAiReport = async () => {
    setReportModalOpen(true);
    setGeneratingReport(true);
    setCopiedReport(false);
    try {
      const res = await adminAiService.generateOverviewReport({
        totalHouseholds: stats.totalHouseholds,
        hhPermanent: stats.hhPermanent,
        hhTemporary: stats.hhTemporary,
        totalMembers: stats.totalMembers,
        memPermanent: stats.memPermanent,
        memTemporary: stats.memTemporary,
        memAbsent: stats.memAbsent,
        vneidLv2: stats.vneidLv2,
        vneidLv1: stats.vneidLv1,
        vneidRate: stats.vneidRate,
        totalCollectedVnd: stats.totalCollectedVnd,
        totalPaidTx: stats.totalPaidTx,
        totalExpectedTx: stats.totalExpectedTx,
        unpaidHouseholdsCount: stats.unpaidHouseholdsCount,
        pendingTxCount: stats.pendingTxCount,
        campaignSummaries: stats.campaignSummaries,
        pendingFeedbackCount: stats.pendingFeedbackCount,
        processingFeedbackCount: stats.processingFeedbackCount,
        resolvedFeedbackCount: stats.resolvedFeedbackCount,
        pendingServiceCount: stats.pendingServiceCount,
        activeEmergencyCount: stats.activeEmergencyCount,
        coordinatingEmergencyCount: stats.coordinatingEmergencyCount,
        resolvedEmergencyCount: stats.resolvedEmergencyCount,
        pendingUsersCount,
      });
      setReportText(res.report);
      setReportSource(res.source);
    } catch {
      onToast('error', 'Không thể khởi tạo báo cáo tổng hợp. Vui lòng thử lại.');
    } finally {
      setGeneratingReport(false);
    }
  };

  const handleCopyReport = async () => {
    if (!reportText.trim()) return;
    try {
      await navigator.clipboard.writeText(reportText);
      setCopiedReport(true);
      onToast('success', 'Đã sao chép nội dung báo cáo vào bộ nhớ tạm.');
      setTimeout(() => setCopiedReport(false), 2500);
    } catch {
      onToast('error', 'Không thể sao chép tự động. Vui lòng chọn và sao chép thủ công.');
    }
  };

  const handlePublishReport = () => {
    if (!reportText.trim()) return;
    const dateStr = new Date().toLocaleDateString('vi-VN');
    onPublishReportAsAnnouncement?.({
      title: `Báo cáo tổng hợp tình hình Tổ dân phố 5 (${dateStr})`,
      category: 'Thông tin chung',
      content: reportText,
    });
    setReportModalOpen(false);
  };

  const handleExportResidentsCsv = () => {
    const hhMap = new Map(households.map((h) => [h.id, h]));
    if (members.length > 0) {
      exportToCsv(
        `bao_cao_nhan_khau_tdp5_${new Date().toISOString().slice(0, 10)}.csv`,
        [
          'Mã hộ',
          'Chủ hộ',
          'Địa chỉ',
          'Họ tên nhân khẩu',
          'Quan hệ',
          'Giới tính',
          'Ngày sinh',
          'CCCD',
          'SĐT',
          'Nghề nghiệp',
          'Trạng thái cư trú',
          'Định danh VNeID',
        ],
        members.map((m) => {
          const hh = hhMap.get(m.householdId);
          return [
            hh?.code || '',
            hh?.headName || '',
            hh?.address || '',
            m.fullName,
            m.relationship,
            m.gender || '',
            m.dob,
            m.cccd,
            m.phone || hh?.phone || '',
            m.occupation,
            m.residencyStatus || hh?.residencyType || 'Thường trú',
            m.vneidStatus || 'Chưa định danh',
          ];
        })
      );
      onToast('success', `Đã xuất báo cáo CSV gồm ${members.length} nhân khẩu.`);
    } else {
      exportToCsv(
        `bao_cao_ho_gia_dinh_tdp5_${new Date().toISOString().slice(0, 10)}.csv`,
        ['Mã hộ', 'Chủ hộ', 'Số nhà', 'Địa chỉ', 'Loại cư trú', 'SĐT'],
        households.map((h) => [
          h.code,
          h.headName,
          h.houseNumber,
          h.address,
          h.residencyType,
          h.phone,
        ])
      );
      onToast('success', `Đã xuất báo cáo CSV gồm ${households.length} hộ gia đình.`);
    }
  };

  const handleExportFeesCsv = () => {
    const campMap = new Map(campaigns.map((c) => [c.id, c]));
    exportToCsv(
      `bao_cao_thu_phi_tdp5_${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Mã hộ',
        'Chủ hộ',
        'Khoản thu',
        'Số tiền (VNĐ)',
        'Trạng thái',
        'Thời gian nộp',
        'Ghi chú',
      ],
      transactions.map((tx) => {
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
    onToast('success', `Đã xuất báo cáo CSV gồm ${transactions.length} giao dịch thu phí.`);
  };

  const quickActions = [
    {
      id: 'emergency',
      title: 'Điều hành Khẩn cấp SOS',
      desc:
        stats.activeEmergencyCount > 0
          ? `${stats.activeEmergencyCount} sự cố đang báo động cần ứng cứu`
          : stats.coordinatingEmergencyCount > 0
          ? `${stats.coordinatingEmergencyCount} sự cố đang điều phối`
          : 'Không có báo động SOS đang mở',
      count: stats.activeEmergencyCount,
      icon: Siren,
      tone:
        stats.activeEmergencyCount > 0
          ? 'border-rose-300 dark:border-red-500/40 bg-rose-50/70 dark:bg-red-500/15 text-[#DC2626] dark:text-red-400 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] dark:shadow-lg dark:shadow-black/30'
          : 'border-[#E7E5E4] dark:border-slate-800/90 bg-white dark:bg-[#131926] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] dark:shadow-xl dark:shadow-black/40',
    },
    {
      id: 'approvals',
      title: 'Duyệt tài khoản cư dân',
      desc: 'Đối chiếu hộ khẩu & kích hoạt tài khoản mới',
      count: pendingUsersCount,
      icon: UserCheck,
      tone: 'border-[#E7E5E4] dark:border-slate-800/90 bg-white dark:bg-[#131926] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] dark:shadow-xl dark:shadow-black/40',
    },
    {
      id: 'services',
      title: 'Hồ sơ dịch vụ hành chính',
      desc: 'Tiếp nhận xác nhận cư trú, tạm trú & trả kết quả',
      count: stats.pendingServiceCount,
      icon: FileBadge2,
      tone: 'border-[#E7E5E4] dark:border-slate-800/90 bg-white dark:bg-[#131926] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] dark:shadow-xl dark:shadow-black/40',
    },
    {
      id: 'fees',
      title: 'Đối soát biên lai VietQR',
      desc: 'Kiểm tra ảnh chuyển khoản từ các hộ gia đình',
      count: stats.pendingTxCount,
      icon: Wallet,
      tone: 'border-[#E7E5E4] dark:border-slate-800/90 bg-white dark:bg-[#131926] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] dark:shadow-xl dark:shadow-black/40',
    },
    {
      id: 'feedbacks',
      title: 'Phản ánh & Kiến nghị mới',
      desc: 'Phân loại và cập nhật kết quả xử lý',
      count: stats.pendingFeedbackCount,
      icon: MessageSquareText,
      tone: 'border-[#E7E5E4] dark:border-slate-800/90 bg-white dark:bg-[#131926] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] dark:shadow-xl dark:shadow-black/40',
    },
    {
      id: 'residents',
      title: 'Sổ hộ khẩu & Nhân khẩu',
      desc: 'Tra cứu nhanh hộ dân, thêm mới hoặc cập nhật VNeID',
      count: stats.totalHouseholds,
      icon: Users,
      tone: 'border-[#E7E5E4] dark:border-slate-800/90 bg-white dark:bg-[#131926] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] dark:shadow-xl dark:shadow-black/40',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header + Export Reports Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-stone-900 dark:text-[#F8FAFC]">
            Tổng quan & Thống kê Điều hành
          </h2>
          <p className="mt-1 text-sm text-stone-500 dark:text-[#94A3B8]">
            Bức tranh toàn cảnh dân cư, định danh VNeID, tiến độ thu quỹ và các hạng mục cần xử lý tại Tổ dân phố 5 - Phường Thiên Hương.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleGenerateAiReport}
            disabled={generatingReport}
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-[#B91C1C] to-[#D97706] hover:from-[#991B1B] hover:to-[#B45309] dark:from-[#DC2626] dark:to-[#D97706] dark:hover:from-[#EF4444] dark:hover:to-[#F59E0B] text-white shadow-sm dark:shadow-lg dark:shadow-red-950/40 transition-all disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {generatingReport ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            AI Tổng hợp & Lập báo cáo
          </button>
          <button
            type="button"
            onClick={handleExportResidentsCsv}
            className="flex-1 sm:flex-none min-h-[44px] inline-flex items-center justify-center gap-2 px-3 sm:px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium border border-[#E7E5E4] dark:border-slate-700/80 bg-white dark:bg-[#131926] hover:bg-[#F8F7F4] dark:hover:bg-slate-800/70 text-stone-700 dark:text-[#F8FAFC] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-[#B91C1C] dark:text-amber-400 shrink-0" />
            Xuất CSV Nhân khẩu
          </button>
          <button
            type="button"
            onClick={handleExportFeesCsv}
            className="flex-1 sm:flex-none min-h-[44px] inline-flex items-center justify-center gap-2 px-3 sm:px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium border border-[#E7E5E4] dark:border-slate-700/80 bg-white dark:bg-[#131926] hover:bg-[#F8F7F4] dark:hover:bg-slate-800/70 text-stone-700 dark:text-[#F8FAFC] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-[#0D9488] dark:text-teal-400 shrink-0" />
            Xuất CSV Thu phí
          </button>
        </div>
      </div>

      {/* Civic Welcome & Real-Time Operational Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#FEF9C3] via-[#FFFBEB] to-[#FEF3C7] dark:from-[#1A0D10] dark:via-[#131926] dark:to-[#1F1810] border border-[#FDE68A] dark:border-amber-500/30 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] px-4 py-3.5 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider bg-[#B91C1C] dark:bg-[#DC2626] text-white shrink-0">
            Cổng dịch vụ công số
          </span>
          <p className="text-xs sm:text-sm font-medium text-stone-800 dark:text-slate-200">
            Ban điều hành Tổ dân phố 5 · Quản lý{' '}
            <strong className="font-mono tabular-nums text-[#991B1B] dark:text-amber-400">
              {stats.totalHouseholds}
            </strong>{' '}
            hộ gia đình,{' '}
            <strong className="font-mono tabular-nums text-[#991B1B] dark:text-amber-400">
              {stats.totalMembers}
            </strong>{' '}
            nhân khẩu và{' '}
            <strong className="font-mono tabular-nums text-[#B91C1C] dark:text-amber-400">
              {pendingUsersCount +
                stats.pendingServiceCount +
                stats.pendingTxCount +
                stats.pendingFeedbackCount}
            </strong>{' '}
            hồ sơ chờ xử lý.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('announcements')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#991B1B] dark:text-amber-400 hover:underline shrink-0 cursor-pointer self-start sm:self-auto"
        >
          Phát thông báo toàn tổ
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 p-3.5 sm:p-5 shadow-sm dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] dark:shadow-xl dark:shadow-black/40 flex flex-col justify-between gap-2.5 sm:gap-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-medium text-stone-500 dark:text-[#94A3B8] leading-snug">
                Tổng hộ gia đình
              </p>
              <p className="mt-1 sm:mt-1.5 text-xl sm:text-2xl font-bold font-mono text-stone-900 dark:text-[#F8FAFC] tabular-nums">
                {stats.totalHouseholds}
              </p>
            </div>
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-transparent dark:border-blue-500/30 flex items-center justify-center shrink-0">
              <Home className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs text-stone-500 dark:text-[#94A3B8] tabular-nums">
              <span className="truncate">Thường trú {stats.hhPermanent}</span>
              <span className="font-mono font-semibold text-stone-700 dark:text-slate-300 shrink-0">
                {stats.hhPermPct}%
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-stone-100 dark:bg-[#1E293B] overflow-hidden">
              <div
                className="h-full rounded-full bg-blue-600 dark:bg-blue-500 transition-all"
                style={{ width: `${stats.hhPermPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 p-3.5 sm:p-5 shadow-sm dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] dark:shadow-xl dark:shadow-black/40 flex flex-col justify-between gap-2.5 sm:gap-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-medium text-stone-500 dark:text-[#94A3B8] leading-snug">
                Nhân khẩu & VNeID
              </p>
              <p className="mt-1 sm:mt-1.5 text-xl sm:text-2xl font-bold font-mono text-stone-900 dark:text-[#F8FAFC] tabular-nums">
                {stats.totalMembers}
              </p>
            </div>
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-transparent dark:border-emerald-500/30 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs text-stone-500 dark:text-[#94A3B8] tabular-nums">
              <span className="truncate">
                Mức 2 ({stats.vneidLv2}/{stats.totalMembers})
              </span>
              <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                {stats.vneidRate}%
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-stone-100 dark:bg-[#1E293B] overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${stats.vneidRate}%` }}
              />
            </div>
          </div>
        </div>

        <div className="rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 p-3.5 sm:p-5 shadow-sm dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] dark:shadow-xl dark:shadow-black/40 flex flex-col justify-between gap-2.5 sm:gap-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-medium text-stone-500 dark:text-[#94A3B8] leading-snug">
                Thực thu đã xác nhận
              </p>
              <p className="mt-1 sm:mt-1.5 text-base sm:text-2xl font-bold font-mono text-stone-900 dark:text-[#F8FAFC] tabular-nums truncate">
                {formatVND(stats.totalCollectedVnd)}
              </p>
            </div>
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-amber-50 dark:bg-amber-500/15 text-[#D97706] dark:text-amber-400 border border-transparent dark:border-amber-500/30 flex items-center justify-center shrink-0">
              <Wallet className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs text-stone-500 dark:text-[#94A3B8] tabular-nums">
              <span className="truncate">
                ({stats.totalPaidTx}/{stats.totalExpectedTx} lượt)
              </span>
              <span className="font-mono font-semibold text-[#D97706] dark:text-amber-400 shrink-0">
                {stats.feeCompletionRate}%
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-stone-100 dark:bg-[#1E293B] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#D97706] dark:bg-amber-500 transition-all"
                style={{ width: `${stats.feeCompletionRate}%` }}
              />
            </div>
          </div>
        </div>

        <div className="rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 p-3.5 sm:p-5 shadow-sm dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] dark:shadow-xl dark:shadow-black/40 flex flex-col justify-between gap-2.5 sm:gap-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-medium text-stone-500 dark:text-[#94A3B8] leading-snug">
                Việc cần xử lý
              </p>
              <p className="mt-1 sm:mt-1.5 text-xl sm:text-2xl font-bold font-mono text-[#B91C1C] dark:text-amber-400 tabular-nums">
                {pendingUsersCount +
                  stats.pendingServiceCount +
                  stats.pendingTxCount +
                  stats.pendingFeedbackCount}
              </p>
            </div>
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-red-50 dark:bg-red-500/15 text-[#B91C1C] dark:text-red-400 border border-transparent dark:border-red-500/30 flex items-center justify-center shrink-0">
              <FileBadge2 className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
            </div>
          </div>
          <p className="text-[11px] sm:text-xs text-stone-500 dark:text-[#94A3B8] tabular-nums pt-1 border-t border-stone-100 dark:border-slate-800/80 truncate">
            TK {pendingUsersCount} · HC {stats.pendingServiceCount} · QR{' '}
            {stats.pendingTxCount} · PA {stats.pendingFeedbackCount}
          </p>
        </div>
      </div>

      {/* Analytics Charts */}
      <AdminAnalyticsCharts
        households={households}
        members={members}
        campaigns={campaigns}
        transactions={transactions}
      />

      {/* Quick Action Cards */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-stone-900 dark:text-[#F8FAFC]">
          Trung tâm điều phối tác vụ nhanh
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {quickActions.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`group rounded-[14px] border p-4 shadow-sm text-left flex items-center justify-between gap-3 hover:border-[#B91C1C]/50 dark:hover:border-amber-500/40 transition-all cursor-pointer ${item.tone}`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-stone-100 dark:bg-[#0D121C] border border-transparent dark:border-slate-800/80 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-stone-900 dark:text-[#F8FAFC] truncate">
                      {item.title}
                    </p>
                    <p className="text-xs text-stone-500 dark:text-[#94A3B8] mt-0.5 line-clamp-1">
                      {item.desc}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="px-2.5 py-1 rounded-full text-xs font-mono font-bold tabular-nums bg-stone-100 dark:bg-[#0D121C] border border-transparent dark:border-slate-800/80 text-stone-800 dark:text-slate-200">
                    {item.count}
                  </span>
                  <ArrowRight className="w-4 h-4 text-stone-400 dark:text-[#64748B] group-hover:text-[#B91C1C] dark:group-hover:text-amber-400 transition-colors" />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* AI Overview Report Modal */}
      <Modal
        open={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        title="Báo cáo tổng hợp tình hình Tổ dân phố 5"
        subtitle="Số liệu được tổng hợp trực tiếp từ Cloud Firestore theo thời gian thực."
        maxWidthClass="max-w-3xl"
      >
        <div className="space-y-4">
          {generatingReport ? (
            <div className="py-12 flex flex-col items-center justify-center text-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#B91C1C]/15 to-[#D97706]/15 border border-amber-200 dark:border-amber-500/30 flex items-center justify-center">
                <Loader2 className="w-6 h-6 text-[#B91C1C] dark:text-amber-400 animate-spin" />
              </div>
              <div>
                <p className="text-sm font-semibold text-stone-900 dark:text-[#F8FAFC]">
                  Trợ lý AI đang tổng hợp số liệu và biên tập báo cáo...
                </p>
                <p className="text-xs text-stone-500 dark:text-[#94A3B8] mt-1">
                  Đang phân tích {stats.totalHouseholds} hộ, {stats.totalMembers} nhân khẩu, {campaigns.length} đợt thu và {feedbacks.length} kiến nghị.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-[#B45309] border border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30">
                  <Sparkles className="w-3.5 h-3.5" />
                  {reportSource === 'gemini'
                    ? 'Biên tập bởi Gemini AI'
                    : 'Biên tập theo chuẩn hành chính tự động'}
                </div>
                <button
                  type="button"
                  onClick={handleGenerateAiReport}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 dark:text-slate-300 hover:text-[#B91C1C] dark:hover:text-amber-400 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Tổng hợp lại
                </button>
              </div>

              <textarea
                rows={15}
                value={reportText}
                onChange={(e) => setReportText(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-[#F8F7F4] dark:bg-[#0D121C] border border-[#E7E5E4] dark:border-slate-700/80 text-sm text-stone-800 dark:text-[#F8FAFC] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
              />

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[#E7E5E4] dark:border-slate-800/80">
                <button
                  type="button"
                  onClick={() => setReportModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-stone-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800/70 cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  onClick={handleCopyReport}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border border-[#E7E5E4] dark:border-slate-700/80 bg-white dark:bg-[#131926] hover:bg-[#F8F7F4] dark:hover:bg-slate-800/70 text-stone-700 dark:text-[#F8FAFC] cursor-pointer"
                >
                  {copiedReport ? (
                    <Check className="w-4 h-4 text-[#10B981]" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                  {copiedReport ? 'Đã sao chép' : 'Sao chép báo cáo'}
                </button>
                {onPublishReportAsAnnouncement && (
                  <button
                    type="button"
                    onClick={handlePublishReport}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#EF4444] text-white shadow-sm dark:shadow-lg dark:shadow-red-950/50 cursor-pointer"
                  >
                    <Megaphone className="w-4 h-4" />
                    Đăng thành thông báo
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </Modal>
    </div>
  );
};
