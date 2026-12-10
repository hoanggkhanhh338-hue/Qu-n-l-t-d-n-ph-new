import React, { useMemo, useState } from 'react';
import {
  Building,
  Edit3,
  Home,
  MapPin,
  MessageSquareWarning,
  Phone,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  Feedback,
  Gender,
  Household,
  Member,
  MemberResidencyStatus,
  ResidencyType,
  VNeIDStatus,
} from '@/src/types/models';
import { residentService } from '@/src/services/residentService';
import { formatDateVN } from '@/src/utils/formatters';
import { Drawer } from '@/src/components/ui/Drawer';
import { Modal } from '@/src/components/ui/Modal';
import {
  MemberResidencyBadge,
  VNeIDStatusBadge,
} from '@/src/components/ui/StatusIndicator';

interface ResidentManagementViewProps {
  households: Household[];
  members: Member[];
  feedbacks: Feedback[];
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

export const ResidentManagementView: React.FC<ResidentManagementViewProps> = ({
  households,
  members,
  feedbacks,
  onToast,
}) => {
  const [search, setSearch] = useState('');
  const [residencyFilter, setResidencyFilter] = useState<'Tất cả' | ResidencyType>('Tất cả');
  const [selectedHouseholdId, setSelectedHouseholdId] = useState<string | null>(null);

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

  // Confirm delete household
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
    const maleCount = members.filter((m) => m.gender === 'Nam').length;
    const femaleCount = members.filter((m) => m.gender === 'Nữ').length;
    const genderKnown = maleCount + femaleCount;
    const malePct = genderKnown > 0 ? Math.round((maleCount / genderKnown) * 100) : 0;
    const femalePct = genderKnown > 0 ? 100 - malePct : 0;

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

    const pendingFeedbackCount = feedbacks.filter((f) => f.status === 'pending').length;
    const processingFeedbackCount = feedbacks.filter((f) => f.status === 'processing').length;

    return {
      totalHouseholds: households.length,
      hhPermanent,
      hhTemporary,
      totalMembers,
      maleCount,
      femaleCount,
      malePct,
      femalePct,
      memPermanent,
      memTemporary,
      memAbsent,
      pendingFeedbackCount,
      processingFeedbackCount,
    };
  }, [households, members, feedbacks]);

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

  const selectedHousehold = useMemo(
    () => households.find((h) => h.id === selectedHouseholdId) ?? null,
    [households, selectedHouseholdId]
  );

  const selectedMembers = useMemo(
    () =>
      selectedHousehold ? members.filter((m) => m.householdId === selectedHousehold.id) : [],
    [members, selectedHousehold]
  );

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
        onToast('success', `Đã thêm nhân khẩu ${memName.trim()} vào hộ ${selectedHousehold.code}.`);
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            Quản lý Cư dân & Hộ gia đình
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Sổ hộ khẩu điện tử, biến động nhân khẩu và định danh VNeID tại Tổ dân phố 5 - Phường Thiên Hương.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateHousehold}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Thêm hộ gia đình
        </button>
      </div>

      {/* 4 Production KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Tổng số hộ gia đình
            </p>
            <Home className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono text-slate-900 dark:text-slate-100 tabular-nums">
            {stats.totalHouseholds}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Thường trú: <span className="font-semibold text-slate-700 dark:text-slate-300">{stats.hhPermanent}</span> · Tạm trú:{' '}
            <span className="font-semibold text-slate-700 dark:text-slate-300">{stats.hhTemporary}</span>
          </p>
        </div>

        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Tổng số nhân khẩu
            </p>
            <Users className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono text-slate-900 dark:text-slate-100 tabular-nums">
            {stats.totalMembers}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Nam: <span className="font-semibold text-slate-700 dark:text-slate-300">{stats.maleCount} ({stats.malePct}%)</span> · Nữ:{' '}
            <span className="font-semibold text-slate-700 dark:text-slate-300">{stats.femaleCount} ({stats.femalePct}%)</span>
          </p>
        </div>

        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Tình trạng cư trú nhân khẩu
            </p>
            <MapPin className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          </div>
          <div className="mt-2 flex items-baseline gap-2.5 font-mono tabular-nums">
            <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {stats.memPermanent}
            </span>
            <span className="text-xs text-slate-400">/</span>
            <span className="text-lg font-bold text-indigo-600 dark:text-indigo-400">
              {stats.memTemporary}
            </span>
            <span className="text-xs text-slate-400">/</span>
            <span className="text-lg font-bold text-amber-600 dark:text-amber-400">
              {stats.memAbsent}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            Thường trú / Tạm trú / Tạm vắng
          </p>
        </div>

        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Phản ánh chờ xử lý
            </p>
            <MessageSquareWarning className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono text-amber-600 dark:text-amber-400 tabular-nums">
            {stats.pendingFeedbackCount}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Đang xử lý: <span className="font-semibold text-slate-700 dark:text-slate-300">{stats.processingFeedbackCount}</span> · Tổng:{' '}
            <span className="font-semibold text-slate-700 dark:text-slate-300">{feedbacks.length}</span>
          </p>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo tên chủ hộ, thành viên, mã hộ, CCCD..."
            className="w-full pl-9 pr-3.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 self-start md:self-auto">
          {(['Tất cả', 'Thường trú', 'Tạm trú'] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setResidencyFilter(option)}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                residencyFilter === option
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      {/* Household Table */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        {filteredHouseholds.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Building className="w-10 h-10 text-slate-400 mx-auto" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {households.length === 0
                ? 'Chưa có dữ liệu hộ gia đình'
                : 'Không tìm thấy hộ gia đình phù hợp'}
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {households.length === 0
                ? 'Hệ thống chưa ghi nhận hộ khẩu nào trên Cloud Firestore. Hãy tạo hộ gia đình đầu tiên để bắt đầu quản lý nhân khẩu.'
                : 'Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc loại cư trú.'}
            </p>
            {households.length === 0 && (
              <button
                type="button"
                onClick={openCreateHousehold}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
              >
                <Plus className="w-4 h-4" />
                Thêm hộ gia đình đầu tiên
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4">Mã hộ</th>
                  <th className="py-3 px-4">Chủ hộ</th>
                  <th className="py-3 px-4">Số nhà / Địa chỉ</th>
                  <th className="py-3 px-4">Loại cư trú</th>
                  <th className="py-3 px-4 text-right">Nhân khẩu</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filteredHouseholds.map((hh) => {
                  const count = members.filter((m) => m.householdId === hh.id).length;
                  return (
                    <tr
                      key={hh.id}
                      onClick={() => {
                        setSelectedHouseholdId(hh.id);
                        setConfirmDeleteHh(false);
                      }}
                      className="hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-4 font-mono font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums whitespace-nowrap">
                        {hh.code}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                          {hh.headName}
                        </p>
                        <p className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                          {hh.phone}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                        <p className="font-medium text-slate-800 dark:text-slate-200">
                          {hh.houseNumber}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-xs">
                          {hh.address}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`text-xs font-medium ${
                            hh.residencyType === 'Thường trú'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-indigo-700 dark:text-indigo-400'
                          }`}
                        >
                          {hh.residencyType}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        {count}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedHouseholdId(hh.id);
                            setConfirmDeleteHh(false);
                          }}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          Chi tiết
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Household Detail & Member Management Drawer */}
      <Drawer
        open={Boolean(selectedHousehold)}
        onClose={() => {
          setSelectedHouseholdId(null);
          setConfirmDeleteHh(false);
        }}
        title={selectedHousehold ? `Hộ ${selectedHousehold.code} · ${selectedHousehold.headName}` : ''}
        subtitle={selectedHousehold?.address}
        widthClass="max-w-2xl"
      >
        {selectedHousehold && (
          <div className="space-y-6">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  <Home className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span>Thông tin hộ khẩu</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditHousehold(selectedHousehold)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Sửa hộ
                  </button>
                  {!confirmDeleteHh ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteHh(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Xóa hộ
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleDeleteHousehold}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-rose-600 text-white hover:bg-rose-700"
                      >
                        Xác nhận xóa
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteHh(false)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
                      >
                        Hủy
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-mono tabular-nums">{selectedHousehold.phone}</span>
                </div>
                <div className="text-slate-600 dark:text-slate-300">
                  Cư trú: <span className="font-medium">{selectedHousehold.residencyType}</span>
                </div>
                <div className="sm:col-span-2 flex items-start gap-2 text-slate-600 dark:text-slate-300">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                  <span>{selectedHousehold.address}</span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-slate-500" />
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Danh sách nhân khẩu ({selectedMembers.length})
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={openAddMember}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white whitespace-nowrap shrink-0"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Thêm nhân khẩu
                </button>
              </div>

              {selectedMembers.length === 0 ? (
                <div className="p-6 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-sm text-slate-500">
                  Hộ gia đình chưa có nhân khẩu nào. Nhấn “Thêm nhân khẩu” để nhập thông tin.
                </div>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                  {selectedMembers.map((mem) => (
                    <div
                      key={mem.id}
                      className="p-4 bg-white dark:bg-slate-900 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                    >
                      <div className="space-y-2 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {mem.fullName}
                          </p>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            · {mem.relationship}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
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
                          className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/50"
                          title="Sửa nhân khẩu"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMember(mem)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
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
          </div>
        )}
      </Drawer>

      {/* Add/Edit Household Modal */}
      <Modal
        open={hhModalOpen}
        onClose={() => setHhModalOpen(false)}
        title={editingHousehold ? 'Cập nhật thông tin hộ gia đình' : 'Thêm mới hộ gia đình'}
      >
        <form onSubmit={handleSaveHousehold} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Mã hộ khẩu
              </label>
              <input
                type="text"
                required
                value={hhCode}
                onChange={(e) => setHhCode(e.target.value)}
                placeholder="Nhập mã hộ khẩu"
                className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Loại cư trú
              </label>
              <select
                value={hhResidency}
                onChange={(e) => setHhResidency(e.target.value as ResidencyType)}
                className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="Thường trú">Thường trú</option>
                <option value="Tạm trú">Tạm trú</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Họ tên chủ hộ
              </label>
              <input
                type="text"
                required
                value={hhHeadName}
                onChange={(e) => setHhHeadName(e.target.value)}
                placeholder="Nhập họ tên chủ hộ"
                className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Số điện thoại chủ hộ
              </label>
              <input
                type="tel"
                required
                value={hhPhone}
                onChange={(e) => setHhPhone(e.target.value)}
                placeholder="Nhập số điện thoại"
                className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Số nhà ngắn gọn
            </label>
            <input
              type="text"
              required
              value={hhHouseNumber}
              onChange={(e) => setHhHouseNumber(e.target.value)}
              placeholder="Ví dụ: Số 12, Ngõ 3"
              className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Địa chỉ đầy đủ
            </label>
            <input
              type="text"
              required
              value={hhAddress}
              onChange={(e) => setHhAddress(e.target.value)}
              placeholder="Số nhà, ngõ/đường, Tổ dân phố 5, Phường Thiên Hương"
              className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setHhModalOpen(false)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={savingHh}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-60"
            >
              {savingHh ? 'Đang lưu...' : editingHousehold ? 'Lưu cập nhật' : 'Tạo hộ gia đình'}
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
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Họ và tên
              </label>
              <input
                type="text"
                required
                value={memName}
                onChange={(e) => setMemName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Quan hệ với chủ hộ
              </label>
              <input
                type="text"
                required
                value={memRel}
                onChange={(e) => setMemRel(e.target.value)}
                placeholder="Chủ hộ / Vợ / Chồng / Con..."
                className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Ngày sinh
              </label>
              <input
                type="date"
                required
                value={memDob}
                onChange={(e) => setMemDob(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Giới tính
              </label>
              <select
                value={memGender}
                onChange={(e) => setMemGender(e.target.value as Gender)}
                className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="Nam">Nam</option>
                <option value="Nữ">Nữ</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Số CCCD
              </label>
              <input
                type="text"
                required
                value={memCccd}
                onChange={(e) => setMemCccd(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Số điện thoại (tùy chọn)
              </label>
              <input
                type="tel"
                value={memPhone}
                onChange={(e) => setMemPhone(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Trạng thái định danh VNeID
              </label>
              <select
                value={memVneid}
                onChange={(e) => setMemVneid(e.target.value as VNeIDStatus)}
                className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {VNEID_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Trạng thái cư trú
              </label>
              <select
                value={memResidency}
                onChange={(e) => setMemResidency(e.target.value as MemberResidencyStatus)}
                className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Nghề nghiệp
            </label>
            <input
              type="text"
              required
              value={memOccupation}
              onChange={(e) => setMemOccupation(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setMemberModalOpen(false)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={savingMem}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-60"
            >
              {savingMem ? 'Đang lưu...' : editingMember ? 'Lưu nhân khẩu' : 'Thêm nhân khẩu'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
