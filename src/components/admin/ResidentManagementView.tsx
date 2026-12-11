import React, { useEffect, useMemo, useState } from 'react';
import {
  Building,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  Eye,
  Home,
  MapPin,
  MessageSquareText,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import {
  FeeCampaign,
  Feedback,
  Gender,
  Household,
  Member,
  MemberResidencyStatus,
  ResidencyType,
  Transaction,
  VNeIDStatus,
} from '@/src/types/models';
import { residentService } from '@/src/services/residentService';
import { formatDateTimeVN, formatDateVN, formatVND } from '@/src/utils/formatters';
import { exportToCsv } from '@/src/utils/exportCsv';
import { Drawer } from '@/src/components/ui/Drawer';
import { ImageLightbox, Modal } from '@/src/components/ui/Modal';
import {
  FeedbackStatusTag,
  MemberResidencyBadge,
  TransactionStatusTag,
  VNeIDStatusBadge,
} from '@/src/components/ui/StatusIndicator';

interface ResidentManagementViewProps {
  households: Household[];
  members: Member[];
  feedbacks: Feedback[];
  campaigns: FeeCampaign[];
  transactions: Transaction[];
  quickSelectedHouseholdId?: string | null;
  onClearQuickSelectedHousehold?: () => void;
  onToast: (type: 'success' | 'error', message: string) => void;
}

const VNEID_OPTIONS: VNeIDStatus[] = [
  'Đã định danh mức 2',
  'Đã định danh mức 1',
  'Chưa định danh',
];

const MEMBER_RESIDENCY_OPTIONS: MemberResidencyStatus[] = [
  'Thường trú',
  'Tạm trú',
  'Tạm vắng',
];

const PAGE_SIZE = 10;

export const ResidentManagementView: React.FC<ResidentManagementViewProps> = ({
  households,
  members,
  feedbacks,
  campaigns,
  transactions,
  quickSelectedHouseholdId,
  onClearQuickSelectedHousehold,
  onToast,
}) => {
  const [search, setSearch] = useState('');
  const [residencyFilter, setResidencyFilter] = useState<'Tất cả' | ResidencyType>('Tất cả');
  const [currentPage, setCurrentPage] = useState(1);

  const [selectedHouseholdId, setSelectedHouseholdId] = useState<string | null>(null);
  const [drawerTab, setDrawerTab] = useState<'members' | 'fees' | 'feedbacks'>('members');
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  // Sync external quick selection from Ctrl+K Command Palette
  useEffect(() => {
    if (quickSelectedHouseholdId) {
      setSelectedHouseholdId(quickSelectedHouseholdId);
      setDrawerTab('members');
      onClearQuickSelectedHousehold?.();
    }
  }, [quickSelectedHouseholdId, onClearQuickSelectedHousehold]);

  // Add/Edit Household Modal
  const [hhModalOpen, setHhModalOpen] = useState(false);
  const [editingHousehold, setEditingHousehold] = useState<Household | null>(null);
  const [hhCode, setHhCode] = useState('');
  const [hhHeadName, setHhHeadName] = useState('');
  const [hhHouseNumber, setHhHouseNumber] = useState('');
  const [hhAddress, setHhAddress] = useState('');
  const [hhResidency, setHhResidency] = useState<ResidencyType>('Thường trú');
  const [hhPhone, setHhPhone] = useState('');
  const [savingHh, setSavingHh] = useState(false);
  const [confirmDeleteHh, setConfirmDeleteHh] = useState(false);

  // Add/Edit Member Modal
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [memName, setMemName] = useState('');
  const [memRel, setMemRel] = useState('Thành viên');
  const [memDob, setMemDob] = useState('1990-01-01');
  const [memGender, setMemGender] = useState<Gender>('Nam');
  const [memCccd, setMemCccd] = useState('');
  const [memOccupation, setMemOccupation] = useState('');
  const [memPhone, setMemPhone] = useState('');
  const [memVneid, setMemVneid] = useState<VNeIDStatus>('Chưa định danh');
  const [memResidency, setMemResidency] = useState<MemberResidencyStatus>('Thường trú');
  const [savingMem, setSavingMem] = useState(false);

  const stats = useMemo(() => {
    const householdMap = new Map(households.map((h) => [h.id, h]));
    const hhPermanent = households.filter((h) => h.residencyType === 'Thường trú').length;
    const hhTemporary = households.filter((h) => h.residencyType === 'Tạm trú').length;

    const totalMembers = members.length;
    const vneidLv2 = members.filter((m) => m.vneidStatus === 'Đã định danh mức 2').length;
    const vneidRate =
      totalMembers > 0 ? Math.round((vneidLv2 / totalMembers) * 100) : 0;

    let memTemporary = 0;
    let memAbsent = 0;
    for (const m of members) {
      const hh = householdMap.get(m.householdId);
      const status: MemberResidencyStatus =
        m.residencyStatus ?? (hh?.residencyType === 'Tạm trú' ? 'Tạm trú' : 'Thường trú');
      if (status === 'Tạm trú') memTemporary += 1;
      else if (status === 'Tạm vắng') memAbsent += 1;
    }

    return {
      totalHouseholds: households.length,
      hhPermanent,
      hhTemporary,
      totalMembers,
      vneidLv2,
      vneidRate,
      memTemporary,
      memAbsent,
    };
  }, [households, members]);

  const filteredHouseholds = useMemo(() => {
    const q = search.trim().toLowerCase();
    return households.filter((h) => {
      const matchResidency =
        residencyFilter === 'Tất cả' || h.residencyType === residencyFilter;
      if (!matchResidency) return false;
      if (!q) return true;

      const hhMembers = members.filter((m) => m.householdId === h.id);
      const matchHousehold =
        h.code.toLowerCase().includes(q) ||
        h.headName.toLowerCase().includes(q) ||
        h.houseNumber.toLowerCase().includes(q) ||
        h.address.toLowerCase().includes(q);
      const matchMember = hhMembers.some(
        (m) => m.fullName.toLowerCase().includes(q) || m.cccd.includes(q)
      );
      return matchHousehold || matchMember;
    });
  }, [households, members, residencyFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredHouseholds.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedHouseholds = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredHouseholds.slice(start, start + PAGE_SIZE);
  }, [filteredHouseholds, safePage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, residencyFilter]);

  const selectedHousehold = useMemo(
    () => households.find((h) => h.id === selectedHouseholdId) ?? null,
    [households, selectedHouseholdId]
  );

  const selectedMembers = useMemo(
    () =>
      selectedHousehold ? members.filter((m) => m.householdId === selectedHousehold.id) : [],
    [members, selectedHousehold]
  );

  const selectedHouseholdFeedbacks = useMemo(
    () =>
      selectedHousehold
        ? feedbacks.filter(
            (f) =>
              f.householdId === selectedHousehold.id ||
              f.householdCode === selectedHousehold.code
          )
        : [],
    [feedbacks, selectedHousehold]
  );

  const selectedHouseholdFeeRows = useMemo(() => {
    if (!selectedHousehold) return [];
    const memberCount = Math.max(selectedMembers.length, 1);
    return campaigns.map((camp) => {
      const expected =
        camp.calculationType === 'per_household'
          ? camp.unitAmount
          : camp.unitAmount * memberCount;
      const tx = transactions.find(
        (t) => t.campaignId === camp.id && t.householdId === selectedHousehold.id
      );
      return {
        campaign: camp,
        amount: tx?.amount ?? expected,
        tx,
        status: tx?.status ?? ('unpaid' as const),
      };
    });
  }, [selectedHousehold, selectedMembers.length, campaigns, transactions]);

  const handleExportCsv = () => {
    const hhMap = new Map(households.map((h) => [h.id, h]));
    if (members.length > 0) {
      exportToCsv(
        `danh_sach_cu_dan_tdp5_${new Date().toISOString().slice(0, 10)}.csv`,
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
      onToast('success', `Đã xuất tệp CSV gồm ${members.length} nhân khẩu.`);
    } else {
      exportToCsv(
        `danh_sach_ho_gia_dinh_tdp5_${new Date().toISOString().slice(0, 10)}.csv`,
        ['Mã hộ', 'Chủ hộ', 'Số nhà', 'Địa chỉ', 'Loại cư trú', 'SĐT'],
        filteredHouseholds.map((h) => [
          h.code,
          h.headName,
          h.houseNumber,
          h.address,
          h.residencyType,
          h.phone,
        ])
      );
      onToast('success', `Đã xuất danh sách ${filteredHouseholds.length} hộ gia đình.`);
    }
  };

  const openCreateHousehold = () => {
    setEditingHousehold(null);
    setHhCode(`TDP5-${String(households.length + 1).padStart(3, '0')}`);
    setHhHeadName('');
    setHhHouseNumber('');
    setHhAddress('');
    setHhResidency('Thường trú');
    setHhPhone('');
    setHhModalOpen(true);
  };

  const openEditHousehold = (hh: Household) => {
    setEditingHousehold(hh);
    setHhCode(hh.code);
    setHhHeadName(hh.headName);
    setHhHouseNumber(hh.houseNumber);
    setHhAddress(hh.address);
    setHhResidency(hh.residencyType);
    setHhPhone(hh.phone);
    setHhModalOpen(true);
  };

  const handleSaveHousehold = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingHh(true);
    try {
      if (editingHousehold) {
        await residentService.updateHousehold(editingHousehold.id, {
          code: hhCode.trim().toUpperCase(),
          headName: hhHeadName.trim(),
          houseNumber: hhHouseNumber.trim(),
          address: hhAddress.trim(),
          residencyType: hhResidency,
          phone: hhPhone.trim(),
        });
        onToast('success', `Đã cập nhật thông tin hộ ${hhCode.toUpperCase()}.`);
      } else {
        const created = await residentService.createHousehold({
          code: hhCode.trim().toUpperCase(),
          headName: hhHeadName.trim(),
          houseNumber: hhHouseNumber.trim(),
          address: hhAddress.trim(),
          residencyType: hhResidency,
          phone: hhPhone.trim(),
        });
        setSelectedHouseholdId(created.id);
        setDrawerTab('members');
        onToast('success', `Đã thêm hộ gia đình ${created.code}.`);
      }
      setHhModalOpen(false);
    } catch {
      onToast('error', 'Không thể lưu thông tin hộ gia đình.');
    } finally {
      setSavingHh(false);
    }
  };

  const handleDeleteHousehold = async () => {
    if (!selectedHousehold) return;
    try {
      await residentService.deleteHousehold(selectedHousehold.id);
      const deletedCode = selectedHousehold.code;
      setConfirmDeleteHh(false);
      setSelectedHouseholdId(null);
      onToast('success', `Đã xóa hộ gia đình ${deletedCode}.`);
    } catch {
      onToast('error', 'Không thể xóa hộ gia đình.');
    }
  };

  const openAddMember = () => {
    setEditingMember(null);
    setMemName('');
    setMemRel('Thành viên');
    setMemDob('1995-01-01');
    setMemGender('Nam');
    setMemCccd('');
    setMemOccupation('');
    setMemPhone('');
    setMemVneid('Chưa định danh');
    setMemResidency(
      selectedHousehold?.residencyType === 'Tạm trú' ? 'Tạm trú' : 'Thường trú'
    );
    setMemberModalOpen(true);
  };

  const openEditMember = (mem: Member) => {
    setEditingMember(mem);
    setMemName(mem.fullName);
    setMemRel(mem.relationship);
    setMemDob(mem.dob);
    setMemGender(mem.gender || 'Nam');
    setMemCccd(mem.cccd);
    setMemOccupation(mem.occupation);
    setMemPhone(mem.phone ?? '');
    setMemVneid(mem.vneidStatus ?? 'Chưa định danh');
    setMemResidency(
      mem.residencyStatus ??
        (selectedHousehold?.residencyType === 'Tạm trú' ? 'Tạm trú' : 'Thường trú')
    );
    setMemberModalOpen(true);
  };

  const handleSaveMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHousehold) return;
    setSavingMem(true);
    try {
      if (editingMember) {
        await residentService.updateMember(editingMember.id, {
          fullName: memName.trim(),
          relationship: memRel.trim(),
          dob: memDob,
          gender: memGender,
          cccd: memCccd.trim(),
          occupation: memOccupation.trim(),
          phone: memPhone.trim() || undefined,
          vneidStatus: memVneid,
          residencyStatus: memResidency,
        });
        onToast('success', `Đã cập nhật nhân khẩu ${memName.trim()}.`);
      } else {
        await residentService.addMember({
          householdId: selectedHousehold.id,
          fullName: memName.trim(),
          relationship: memRel.trim(),
          dob: memDob,
          gender: memGender,
          cccd: memCccd.trim(),
          occupation: memOccupation.trim(),
          phone: memPhone.trim() || undefined,
          vneidStatus: memVneid,
          residencyStatus: memResidency,
        });
        onToast(
          'success',
          `Đã thêm nhân khẩu ${memName.trim()} vào hộ ${selectedHousehold.code}.`
        );
      }
      setMemberModalOpen(false);
    } catch {
      onToast('error', 'Không thể lưu thông tin nhân khẩu.');
    } finally {
      setSavingMem(false);
    }
  };

  const handleDeleteMember = async (mem: Member) => {
    try {
      await residentService.deleteMember(mem.id);
      onToast('success', `Đã xóa nhân khẩu ${mem.fullName}.`);
    } catch {
      onToast('error', 'Không thể xóa nhân khẩu.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-[#F8FAFC] tracking-tight">
            Quản lý Cư dân & Hộ gia đình
          </h2>
          <p className="mt-1 text-sm text-stone-500 dark:text-[#94A3B8]">
            Sổ hộ khẩu điện tử, hồ sơ nhân khẩu, trạng thái cư trú và định danh VNeID tại Tổ dân phố 5 - Phường Thiên Hương.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            className="flex-1 sm:flex-none min-h-[44px] inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium border border-[#E7E5E4] dark:border-slate-700/80 bg-white dark:bg-[#131926] hover:bg-[#F8F7F4] dark:hover:bg-slate-800/70 text-stone-700 dark:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4 text-stone-500 dark:text-[#94A3B8]" />
            Xuất CSV
          </button>
          <button
            type="button"
            onClick={openCreateHousehold}
            className="flex-1 sm:flex-none min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#EF4444] text-white shadow-sm dark:shadow-lg dark:shadow-red-950/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Thêm hộ gia đình
          </button>
        </div>
      </div>

      {/* Compact Residency Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] px-3.5 sm:px-5 py-3.5 sm:py-4 shadow-sm dark:shadow-xl dark:shadow-black/40 flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-medium text-stone-500 dark:text-[#94A3B8] truncate">
              Tổng hộ & Thường trú
            </p>
            <div className="mt-1 flex flex-wrap items-baseline gap-1.5">
              <span className="text-xl sm:text-2xl font-bold font-mono text-stone-900 dark:text-[#F8FAFC] tabular-nums">
                {stats.totalHouseholds}
              </span>
              <span className="text-[11px] sm:text-xs text-stone-500 dark:text-[#94A3B8] tabular-nums">
                hộ ({stats.hhPermanent} TT)
              </span>
            </div>
          </div>
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-blue-50 dark:bg-blue-500/15 border border-transparent dark:border-blue-500/30 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Home className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
          </div>
        </div>

        <div className="rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] px-3.5 sm:px-5 py-3.5 sm:py-4 shadow-sm dark:shadow-xl dark:shadow-black/40 flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-medium text-stone-500 dark:text-[#94A3B8] truncate">
              Nhân khẩu & VNeID 2
            </p>
            <div className="mt-1 flex flex-wrap items-baseline gap-1.5">
              <span className="text-xl sm:text-2xl font-bold font-mono text-stone-900 dark:text-[#F8FAFC] tabular-nums">
                {stats.totalMembers}
              </span>
              <span className="text-[11px] sm:text-xs font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">
                {stats.vneidRate}% mức 2
              </span>
            </div>
          </div>
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-transparent dark:border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
          </div>
        </div>

        <div className="col-span-2 sm:col-span-1 rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] px-4 sm:px-5 py-3.5 sm:py-4 shadow-sm dark:shadow-xl dark:shadow-black/40 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-medium text-stone-500 dark:text-[#94A3B8]">
              Biến động Tạm trú / Tạm vắng
            </p>
            <div className="mt-1 flex items-baseline gap-2 font-mono tabular-nums">
              <span className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-[#F8FAFC]">
                {stats.memTemporary + stats.memAbsent}
              </span>
              <span className="text-xs font-sans text-stone-500 dark:text-[#94A3B8]">
                ({stats.memTemporary} tạm trú · {stats.memAbsent} tạm vắng)
              </span>
            </div>
          </div>
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-transparent dark:border-amber-500/30 text-[#D97706] dark:text-amber-400 flex items-center justify-center shrink-0">
            <MapPin className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
          </div>
        </div>
      </div>

      {/* Enterprise Table Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-stone-400 dark:text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm nhanh theo mã hộ, chủ hộ, thành viên, CCCD..."
            className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0D121C] border border-[#E7E5E4] dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
          />
        </div>

        <div className="inline-flex p-1 rounded-xl bg-stone-200/70 dark:bg-[#0D121C] border border-transparent dark:border-slate-800/80 self-start md:self-auto">
          {(['Tất cả', 'Thường trú', 'Tạm trú'] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setResidencyFilter(option)}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                residencyFilter === option
                  ? 'bg-white dark:bg-[#131926] text-[#991B1B] dark:text-amber-400 shadow-xs dark:border dark:border-slate-700/80'
                  : 'text-stone-600 dark:text-[#94A3B8] hover:text-stone-900 dark:hover:text-[#F8FAFC]'
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      {/* Enterprise Households Data Table */}
      <div className="rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] shadow-sm dark:shadow-xl dark:shadow-black/40 overflow-hidden">
        {filteredHouseholds.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Building className="w-10 h-10 text-stone-400 dark:text-[#64748B] mx-auto" />
            <h3 className="text-base font-semibold text-stone-900 dark:text-[#F8FAFC]">
              {households.length === 0
                ? 'Chưa có dữ liệu hộ gia đình'
                : 'Không tìm thấy hộ gia đình phù hợp'}
            </h3>
            <p className="text-sm text-stone-500 dark:text-[#94A3B8] max-w-md mx-auto">
              {households.length === 0
                ? 'Hệ thống chưa ghi nhận hộ khẩu nào trên Cloud Firestore. Hãy tạo hộ gia đình đầu tiên để bắt đầu quản lý nhân khẩu.'
                : 'Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc loại cư trú.'}
            </p>
            {households.length === 0 && (
              <button
                type="button"
                onClick={openCreateHousehold}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#EF4444] text-white transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Thêm hộ gia đình đầu tiên
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Mobile Stacked Cards (< 768px) */}
            <div className="md:hidden divide-y divide-stone-100 dark:divide-slate-800/80">
              {paginatedHouseholds.map((hh) => {
                const hhMembers = members.filter((m) => m.householdId === hh.id);
                const lv2Count = hhMembers.filter(
                  (m) => m.vneidStatus === 'Đã định danh mức 2'
                ).length;
                return (
                  <div
                    key={hh.id}
                    onClick={() => {
                      setSelectedHouseholdId(hh.id);
                      setDrawerTab('members');
                      setConfirmDeleteHh(false);
                    }}
                    className="p-4 space-y-2.5 active:bg-[#F8F7F4] dark:active:bg-slate-800/50 transition-colors cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-bold text-[#B91C1C] dark:text-red-400 bg-red-50 dark:bg-red-500/15 border border-red-200/70 dark:border-red-500/30 px-2 py-0.5 rounded-md tabular-nums">
                            {hh.code}
                          </span>
                          <MemberResidencyBadge
                            status={
                              hh.residencyType === 'Tạm trú' ? 'Tạm trú' : 'Thường trú'
                            }
                          />
                        </div>
                        <p className="mt-1.5 text-sm font-semibold text-stone-900 dark:text-[#F8FAFC]">
                          {hh.headName}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-[#F8F7F4] dark:bg-[#0D121C] border border-[#E7E5E4] dark:border-slate-700/80 text-xs font-mono font-semibold text-stone-800 dark:text-[#F8FAFC] tabular-nums shrink-0">
                        {hhMembers.length} NK
                      </span>
                    </div>

                    <div className="text-xs text-stone-600 dark:text-[#94A3B8] space-y-1">
                      <p className="flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-stone-400 dark:text-[#64748B] shrink-0 mt-0.5" />
                        <span>
                          {hh.houseNumber} · {hh.address}
                        </span>
                      </p>
                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                          <Phone className="w-3.5 h-3.5 text-stone-400 dark:text-[#64748B]" />
                          {hh.phone}
                        </span>
                        <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                          VNeID mức 2: {lv2Count}/{hhMembers.length}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedHouseholdId(hh.id);
                        setDrawerTab('members');
                        setConfirmDeleteHh(false);
                      }}
                      className="w-full min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl border border-[#E7E5E4] dark:border-slate-700/80 bg-[#F8F7F4] dark:bg-[#0D121C] text-xs font-semibold text-stone-700 dark:text-slate-300"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#B91C1C] dark:text-amber-400" />
                      Mở hồ sơ hộ gia đình
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Desktop Data Table (md+) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E7E5E4] dark:border-slate-800/90 bg-[#F8F7F4] dark:bg-[#0D121C] text-xs font-medium text-stone-500 dark:text-[#94A3B8]">
                    <th className="py-3 px-4">Mã hộ</th>
                    <th className="py-3 px-4">Chủ hộ</th>
                    <th className="py-3 px-4">Số nhà / Địa chỉ</th>
                    <th className="py-3 px-4">Cư trú</th>
                    <th className="py-3 px-4">Định danh VNeID</th>
                    <th className="py-3 px-4 text-right">Nhân khẩu</th>
                    <th className="py-3 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-slate-800/80 text-sm">
                  {paginatedHouseholds.map((hh) => {
                    const hhMembers = members.filter((m) => m.householdId === hh.id);
                    const lv2Count = hhMembers.filter(
                      (m) => m.vneidStatus === 'Đã định danh mức 2'
                    ).length;
                    return (
                      <tr
                        key={hh.id}
                        onClick={() => {
                          setSelectedHouseholdId(hh.id);
                          setDrawerTab('members');
                          setConfirmDeleteHh(false);
                        }}
                        className="hover:bg-[#F8F7F4] dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
                      >
                        <td className="py-3 px-4 font-mono font-semibold text-[#B91C1C] dark:text-amber-400 tabular-nums whitespace-nowrap">
                          {hh.code}
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-semibold text-stone-900 dark:text-[#F8FAFC]">
                            {hh.headName}
                          </p>
                          <p className="text-xs font-mono text-stone-500 dark:text-[#94A3B8] tabular-nums">
                            {hh.phone}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-stone-600 dark:text-slate-300">
                          <p className="font-medium text-stone-800 dark:text-[#F8FAFC]">
                            {hh.houseNumber}
                          </p>
                          <p className="text-xs text-stone-500 dark:text-[#94A3B8] truncate max-w-xs">
                            {hh.address}
                          </p>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <MemberResidencyBadge
                            status={
                              hh.residencyType === 'Tạm trú' ? 'Tạm trú' : 'Thường trú'
                            }
                          />
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className="text-xs font-mono tabular-nums text-stone-600 dark:text-slate-300">
                            {lv2Count}/{hhMembers.length} mức 2
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-stone-900 dark:text-[#F8FAFC] tabular-nums">
                          {hhMembers.length}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedHouseholdId(hh.id);
                              setDrawerTab('members');
                              setConfirmDeleteHh(false);
                            }}
                            className="px-3 py-1.5 rounded-lg text-xs font-medium border border-[#E7E5E4] dark:border-slate-700/80 bg-white dark:bg-[#0D121C] text-stone-700 dark:text-slate-300 hover:bg-[#F8F7F4] dark:hover:bg-slate-800/70 cursor-pointer"
                          >
                            Hồ sơ
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="px-4 py-3 border-t border-[#E7E5E4] dark:border-slate-800/90 bg-[#F8F7F4] dark:bg-[#0D121C] flex flex-wrap items-center justify-between gap-3 text-xs text-stone-500 dark:text-[#94A3B8]">
              <span className="tabular-nums">
                Hiển thị{' '}
                <span className="font-semibold text-stone-700 dark:text-[#F8FAFC]">
                  {(safePage - 1) * PAGE_SIZE + 1}–
                  {Math.min(safePage * PAGE_SIZE, filteredHouseholds.length)}
                </span>{' '}
                trên tổng số{' '}
                <span className="font-semibold text-stone-700 dark:text-[#F8FAFC]">
                  {filteredHouseholds.length}
                </span>{' '}
                hộ gia đình
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border border-[#E7E5E4] dark:border-slate-700/80 bg-white dark:bg-[#131926] dark:text-[#F8FAFC] disabled:opacity-40 hover:bg-[#F8F7F4] dark:hover:bg-slate-800/70 cursor-pointer disabled:cursor-not-allowed"
                  aria-label="Trang trước"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-2.5 font-mono tabular-nums font-medium text-stone-700 dark:text-[#F8FAFC]">
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border border-[#E7E5E4] dark:border-slate-700/80 bg-white dark:bg-[#131926] dark:text-[#F8FAFC] disabled:opacity-40 hover:bg-[#F8F7F4] dark:hover:bg-slate-800/70 cursor-pointer disabled:cursor-not-allowed"
                  aria-label="Trang sau"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Slide-over Household Detail Panel with Internal Tabs */}
      <Drawer
        open={Boolean(selectedHousehold)}
        onClose={() => {
          setSelectedHouseholdId(null);
          setConfirmDeleteHh(false);
        }}
        title={
          selectedHousehold
            ? `Hộ ${selectedHousehold.code} · ${selectedHousehold.headName}`
            : ''
        }
        subtitle={selectedHousehold?.address}
        widthClass="max-w-2xl"
        headerExtra={
          selectedHousehold && (
            <div className="flex items-center gap-1 p-1 rounded-xl bg-stone-200/70 dark:bg-[#0D121C] border border-transparent dark:border-slate-800/80 overflow-x-auto">
              <button
                type="button"
                onClick={() => setDrawerTab('members')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  drawerTab === 'members'
                    ? 'bg-white dark:bg-[#131926] text-[#991B1B] dark:text-amber-400 shadow-xs dark:border dark:border-slate-700/80'
                    : 'text-stone-600 dark:text-[#94A3B8] hover:text-stone-900 dark:hover:text-[#F8FAFC]'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                Danh sách nhân khẩu ({selectedMembers.length})
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab('fees')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  drawerTab === 'fees'
                    ? 'bg-white dark:bg-[#131926] text-[#991B1B] dark:text-amber-400 shadow-xs dark:border dark:border-slate-700/80'
                    : 'text-stone-600 dark:text-[#94A3B8] hover:text-stone-900 dark:hover:text-[#F8FAFC]'
                }`}
              >
                <Wallet className="w-3.5 h-3.5" />
                Lịch sử đóng phí ({selectedHouseholdFeeRows.length})
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab('feedbacks')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  drawerTab === 'feedbacks'
                    ? 'bg-white dark:bg-[#131926] text-[#991B1B] dark:text-amber-400 shadow-xs dark:border dark:border-slate-700/80'
                    : 'text-stone-600 dark:text-[#94A3B8] hover:text-stone-900 dark:hover:text-[#F8FAFC]'
                }`}
              >
                <MessageSquareText className="w-3.5 h-3.5" />
                Lịch sử phản ánh ({selectedHouseholdFeedbacks.length})
              </button>
            </div>
          )
        }
      >
        {selectedHousehold && (
          <div className="space-y-6">
            {drawerTab === 'members' && (
              <>
                <div className="rounded-xl bg-[#F8F7F4] dark:bg-[#0D121C] border border-[#E7E5E4] dark:border-slate-800/90 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-semibold text-stone-900 dark:text-[#F8FAFC]">
                      <Home className="w-4 h-4 text-[#B91C1C] dark:text-amber-400" />
                      <span>Thông tin hộ khẩu</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditHousehold(selectedHousehold)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#E7E5E4] dark:border-slate-700/80 bg-white dark:bg-[#131926] dark:text-[#F8FAFC] hover:bg-[#F8F7F4] dark:hover:bg-slate-800/70 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Sửa hộ
                      </button>
                      {!confirmDeleteHh ? (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteHh(true)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-rose-200 dark:border-red-500/30 text-rose-600 dark:text-red-400 hover:bg-rose-50 dark:hover:bg-red-500/15 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Xóa hộ
                        </button>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={handleDeleteHousehold}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
                          >
                            Xác nhận xóa
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteHh(false)}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-stone-600 dark:text-[#94A3B8] hover:bg-stone-200 dark:hover:bg-slate-800/70 cursor-pointer"
                          >
                            Hủy
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm pt-2 border-t border-[#E7E5E4] dark:border-slate-800/80">
                    <div className="flex items-center gap-2 text-stone-600 dark:text-slate-300">
                      <Phone className="w-3.5 h-3.5 text-stone-400 dark:text-[#64748B]" />
                      <span className="font-mono tabular-nums">{selectedHousehold.phone}</span>
                    </div>
                    <div className="text-stone-600 dark:text-slate-300">
                      Cư trú: <span className="font-medium text-stone-900 dark:text-[#F8FAFC]">{selectedHousehold.residencyType}</span>
                    </div>
                    <div className="sm:col-span-2 flex items-start gap-2 text-stone-600 dark:text-slate-300">
                      <MapPin className="w-3.5 h-3.5 text-stone-400 dark:text-[#64748B] mt-0.5 shrink-0" />
                      <span>{selectedHousehold.address}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-stone-500 dark:text-[#94A3B8]" />
                      <h4 className="text-sm font-semibold text-stone-900 dark:text-[#F8FAFC]">
                        Danh sách nhân khẩu ({selectedMembers.length})
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={openAddMember}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#EF4444] text-white whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      Thêm nhân khẩu
                    </button>
                  </div>

                  {selectedMembers.length === 0 ? (
                    <div className="p-6 rounded-xl border border-dashed border-stone-300 dark:border-slate-700/80 text-center text-sm text-stone-500 dark:text-[#94A3B8]">
                      Hộ gia đình chưa có nhân khẩu nào. Nhấn “Thêm nhân khẩu” để nhập thông tin.
                    </div>
                  ) : (
                    <div className="divide-y divide-[#E7E5E4] dark:divide-slate-800/80 rounded-xl border border-[#E7E5E4] dark:border-slate-800/90 overflow-hidden">
                      {selectedMembers.map((mem) => (
                        <div
                          key={mem.id}
                          className="p-4 bg-white dark:bg-[#131926] flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                        >
                          <div className="space-y-2 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-semibold text-stone-900 dark:text-[#F8FAFC]">
                                {mem.fullName}
                              </p>
                              <span className="text-xs text-stone-500 dark:text-[#94A3B8]">
                                · {mem.relationship}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500 dark:text-[#94A3B8]">
                              {mem.gender && <span>{mem.gender}</span>}
                              <span className="tabular-nums">NS: {formatDateVN(mem.dob)}</span>
                              <span className="font-mono tabular-nums">CCCD: {mem.cccd}</span>
                              <span>{mem.occupation || 'Chưa cập nhật'}</span>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                              <MemberResidencyBadge
                                status={
                                  mem.residencyStatus ??
                                  (selectedHousehold.residencyType === 'Tạm trú'
                                    ? 'Tạm trú'
                                    : 'Thường trú')
                                }
                              />
                              <VNeIDStatusBadge status={mem.vneidStatus} />
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditMember(mem)}
                              className="p-1.5 rounded-lg text-stone-500 dark:text-[#94A3B8] hover:text-[#B91C1C] hover:bg-red-50 dark:hover:text-amber-400 dark:hover:bg-amber-500/15 cursor-pointer"
                              title="Sửa nhân khẩu"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteMember(mem)}
                              className="p-1.5 rounded-lg text-stone-500 dark:text-[#94A3B8] hover:text-rose-600 hover:bg-rose-50 dark:hover:text-red-400 dark:hover:bg-red-500/15 cursor-pointer"
                              title="Xóa nhân khẩu"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            {drawerTab === 'fees' && (
              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-stone-900 dark:text-[#F8FAFC]">
                  Tổng hợp các đợt thu phí của hộ {selectedHousehold.code}
                </h4>
                {selectedHouseholdFeeRows.length === 0 ? (
                  <div className="p-8 rounded-xl border border-dashed border-stone-300 dark:border-slate-700/80 text-center text-sm text-stone-500 dark:text-[#94A3B8]">
                    Chưa có đợt thu phí nào được phát hành.
                  </div>
                ) : (
                  <div className="divide-y divide-[#E7E5E4] dark:divide-slate-800/80 rounded-xl border border-[#E7E5E4] dark:border-slate-800/90 overflow-hidden">
                    {selectedHouseholdFeeRows.map(({ campaign, amount, tx, status }) => (
                      <div
                        key={campaign.id}
                        className="p-4 bg-white dark:bg-[#131926] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0">
                          <p className="text-sm font-semibold text-stone-900 dark:text-[#F8FAFC]">
                            {campaign.title}
                          </p>
                          <p className="text-xs text-stone-500 dark:text-[#94A3B8] tabular-nums">
                            Hạn nộp: {formatDateVN(campaign.dueDate)}
                            {tx?.submittedAt
                              ? ` · Nộp lúc ${formatDateTimeVN(tx.submittedAt)}`
                              : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-mono text-sm font-semibold text-stone-900 dark:text-[#F8FAFC] tabular-nums">
                            {formatVND(amount)}
                          </span>
                          <TransactionStatusTag status={status} />
                          {tx?.proofImageUrl && (
                            <button
                              type="button"
                              onClick={() => setLightboxImage(tx.proofImageUrl || null)}
                              className="p-1.5 rounded-lg border border-[#E7E5E4] dark:border-slate-700/80 bg-white dark:bg-[#0D121C] text-stone-500 dark:text-[#94A3B8] hover:text-[#B91C1C] dark:hover:text-amber-400 cursor-pointer"
                              title="Xem biên lai"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {drawerTab === 'feedbacks' && (
              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-stone-900 dark:text-[#F8FAFC]">
                  Phản ánh & Kiến nghị đã gửi từ hộ {selectedHousehold.code}
                </h4>
                {selectedHouseholdFeedbacks.length === 0 ? (
                  <div className="p-8 rounded-xl border border-dashed border-stone-300 dark:border-slate-700/80 text-center text-sm text-stone-500 dark:text-[#94A3B8]">
                    Hộ gia đình chưa gửi phản ánh hay kiến nghị nào.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {selectedHouseholdFeedbacks.map((fb) => (
                      <div
                        key={fb.id}
                        className="p-4 rounded-xl border border-[#E7E5E4] dark:border-slate-800/90 bg-white dark:bg-[#131926] space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs text-stone-500 dark:text-[#94A3B8] tabular-nums">
                              {fb.category} · {formatDateTimeVN(fb.createdAt)}
                            </p>
                            <h5 className="text-sm font-semibold text-stone-900 dark:text-[#F8FAFC] mt-0.5">
                              {fb.title}
                            </h5>
                          </div>
                          <FeedbackStatusTag status={fb.status} />
                        </div>
                        <p className="text-xs text-stone-600 dark:text-slate-300 leading-relaxed">
                          {fb.content}
                        </p>
                        {fb.adminReply && (
                          <div className="p-3 rounded-lg bg-[#F8F7F4] dark:bg-[#0D121C] border border-[#E7E5E4] dark:border-slate-800/80 text-xs text-stone-700 dark:text-slate-300">
                            <span className="font-semibold text-[#B91C1C] dark:text-amber-400">
                              Phản hồi BQL:
                            </span>{' '}
                            {fb.adminReply}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </Drawer>

      {/* Add/Edit Household Modal */}
      <Modal
        open={hhModalOpen}
        onClose={() => setHhModalOpen(false)}
        title={
          editingHousehold ? 'Cập nhật thông tin hộ gia đình' : 'Thêm mới hộ gia đình'
        }
      >
        <form onSubmit={handleSaveHousehold} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1">
                Mã hộ khẩu
              </label>
              <input
                type="text"
                required
                value={hhCode}
                onChange={(e) => setHhCode(e.target.value)}
                placeholder="Nhập mã hộ khẩu"
                className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1">
                Loại cư trú
              </label>
              <select
                value={hhResidency}
                onChange={(e) => setHhResidency(e.target.value as ResidencyType)}
                className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
              >
                <option value="Thường trú">Thường trú</option>
                <option value="Tạm trú">Tạm trú</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1">
                Họ tên chủ hộ
              </label>
              <input
                type="text"
                required
                value={hhHeadName}
                onChange={(e) => setHhHeadName(e.target.value)}
                placeholder="Nhập họ tên chủ hộ"
                className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1">
                Số điện thoại chủ hộ
              </label>
              <input
                type="tel"
                required
                value={hhPhone}
                onChange={(e) => setHhPhone(e.target.value)}
                placeholder="Nhập số điện thoại"
                className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1">
              Số nhà ngắn gọn
            </label>
            <input
              type="text"
              required
              value={hhHouseNumber}
              onChange={(e) => setHhHouseNumber(e.target.value)}
              placeholder="Ví dụ: Số 12, Ngõ 3"
              className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1">
              Địa chỉ đầy đủ
            </label>
            <input
              type="text"
              required
              value={hhAddress}
              onChange={(e) => setHhAddress(e.target.value)}
              placeholder="Số nhà, ngõ/đường, Tổ dân phố 5, Phường Thiên Hương"
              className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setHhModalOpen(false)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-stone-700 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800/70 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={savingHh}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#EF4444] text-white disabled:opacity-60 cursor-pointer"
            >
              {savingHh
                ? 'Đang lưu...'
                : editingHousehold
                ? 'Lưu cập nhật'
                : 'Tạo hộ gia đình'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add/Edit Member Modal */}
      <Modal
        open={memberModalOpen}
        onClose={() => setMemberModalOpen(false)}
        title={editingMember ? 'Sửa thông tin nhân khẩu' : 'Thêm nhân khẩu mới vào hộ'}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSaveMember} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1">
                Họ và tên
              </label>
              <input
                type="text"
                required
                value={memName}
                onChange={(e) => setMemName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1">
                Quan hệ với chủ hộ
              </label>
              <input
                type="text"
                required
                value={memRel}
                onChange={(e) => setMemRel(e.target.value)}
                placeholder="Chủ hộ / Vợ / Chồng / Con..."
                className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1">
                Ngày sinh
              </label>
              <input
                type="date"
                required
                value={memDob}
                onChange={(e) => setMemDob(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1">
                Giới tính
              </label>
              <select
                value={memGender}
                onChange={(e) => setMemGender(e.target.value as Gender)}
                className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
              >
                <option value="Nam">Nam</option>
                <option value="Nữ">Nữ</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1">
                Số CCCD
              </label>
              <input
                type="text"
                required
                value={memCccd}
                onChange={(e) => setMemCccd(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1">
                Số điện thoại (tùy chọn)
              </label>
              <input
                type="tel"
                value={memPhone}
                onChange={(e) => setMemPhone(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1">
                Trạng thái định danh VNeID
              </label>
              <select
                value={memVneid}
                onChange={(e) => setMemVneid(e.target.value as VNeIDStatus)}
                className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
              >
                {VNEID_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1">
                Trạng thái cư trú
              </label>
              <select
                value={memResidency}
                onChange={(e) => setMemResidency(e.target.value as MemberResidencyStatus)}
                className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
              >
                {MEMBER_RESIDENCY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1">
              Nghề nghiệp
            </label>
            <input
              type="text"
              required
              value={memOccupation}
              onChange={(e) => setMemOccupation(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setMemberModalOpen(false)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-stone-700 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800/70 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={savingMem}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#EF4444] text-white disabled:opacity-60 cursor-pointer"
            >
              {savingMem
                ? 'Đang lưu...'
                : editingMember
                ? 'Lưu nhân khẩu'
                : 'Thêm nhân khẩu'}
            </button>
          </div>
        </form>
      </Modal>

      <ImageLightbox
        imageUrl={lightboxImage}
        title="Biên lai chuyển khoản"
        onClose={() => setLightboxImage(null)}
      />
    </div>
  );
};
