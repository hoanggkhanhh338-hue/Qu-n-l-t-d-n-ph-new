import React, { useMemo, useState } from 'react';
import {
  Award,
  Briefcase,
  Calendar,
  CreditCard,
  Edit3,
  Home,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User as UserIcon,
  Users,
} from 'lucide-react';
import { Household, Member, User } from '@/src/types/models';
import { formatDateVN } from '@/src/utils/formatters';
import { residentService } from '@/src/services/residentService';
import { Drawer } from '@/src/components/ui/Drawer';
import { QrSvg } from '@/src/components/ui/QrSvg';
import {
  MemberResidencyBadge,
  VNeIDStatusBadge,
} from '@/src/components/ui/StatusIndicator';

interface HouseholdProfileViewProps {
  user: User;
  household: Household | undefined;
  members: Member[];
  onToast: (type: 'success' | 'error', message: string) => void;
}

export const HouseholdProfileView: React.FC<HouseholdProfileViewProps> = ({
  user,
  household,
  members,
  onToast,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const defaultMember = useMemo(() => {
    return (
      members.find((m) => m.cccd === user.cccd) ??
      members.find((m) => m.relationship === 'Chủ hộ') ??
      members[0]
    );
  }, [members, user.cccd]);

  const [selectedMemberId, setSelectedMemberId] = useState<string>('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [occupation, setOccupation] = useState('');

  const sortedMembers = useMemo(() => {
    return [...members].sort((a, b) => {
      if (a.relationship === 'Chủ hộ' && b.relationship !== 'Chủ hộ') return -1;
      if (a.relationship !== 'Chủ hộ' && b.relationship === 'Chủ hộ') return 1;
      return a.fullName.localeCompare(b.fullName, 'vi');
    });
  }, [members]);

  const vneidLevel2Count = useMemo(
    () => members.filter((m) => m.vneidStatus === 'Đã định danh mức 2').length,
    [members]
  );

  const vneidPercent =
    members.length > 0 ? Math.round((vneidLevel2Count / members.length) * 100) : 0;

  const openDrawer = (targetMember?: Member) => {
    const memberToEdit = targetMember ?? defaultMember;
    if (!memberToEdit) return;
    setSelectedMemberId(memberToEdit.id);
    setPhone(memberToEdit.phone ?? household?.phone ?? '');
    setEmail(memberToEdit.email ?? user.email ?? '');
    setOccupation(memberToEdit.occupation ?? '');
    setDrawerOpen(true);
  };

  const handleSelectMemberChange = (memberId: string) => {
    setSelectedMemberId(memberId);
    const found = members.find((m) => m.id === memberId);
    if (found) {
      setPhone(found.phone ?? '');
      setEmail(found.email ?? '');
      setOccupation(found.occupation ?? '');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!household || !selectedMemberId) return;
    const targetMember = members.find((m) => m.id === selectedMemberId);
    if (!targetMember) return;

    setSaving(true);
    try {
      await residentService.updatePersonalContact(household.id, targetMember, {
        phone,
        email,
        occupation,
      });
      setDrawerOpen(false);
      onToast('success', 'Đã cập nhật thông tin cá nhân lên hệ thống.');
    } catch {
      onToast('error', 'Không thể cập nhật thông tin. Vui lòng thử lại.');
    } finally {
      setSaving(false);
    }
  };

  if (!household) {
    return (
      <div className="rounded-2xl bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] p-10 text-center shadow-sm dark:shadow-xl dark:shadow-black/40">
        <div className="w-12 h-12 rounded-xl bg-[#F8F7F4] dark:bg-[#0D121C] border border-transparent dark:border-slate-800/80 text-stone-400 dark:text-[#64748B] mx-auto mb-3 flex items-center justify-center">
          <Home className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-semibold text-stone-900 dark:text-[#F8FAFC]">
          Chưa liên kết dữ liệu hộ gia đình
        </h2>
        <p className="mt-1.5 text-sm text-stone-500 dark:text-[#94A3B8] max-w-md mx-auto">
          Mã hộ khẩu <span className="font-mono font-semibold text-[#B91C1C] dark:text-amber-400">{user.householdCode}</span> hiện chưa có trong sổ hộ khẩu điện tử. Vui lòng liên hệ Ban điều hành Tổ dân phố 5 để bổ sung.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Civic Service Welcome Banner */}
      <div className="rounded-[14px] bg-gradient-to-r from-[#FEF9C3] via-[#FFFBEB] to-[#FEF3C7] dark:from-[#1A0D10] dark:via-[#131926] dark:to-[#1F1810] border border-[#FDE68A] dark:border-amber-500/30 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#B91C1C] dark:bg-[#DC2626] text-white shadow-xs shrink-0">
            Cổng Dịch vụ công số · TDP 5
          </span>
          <p className="text-xs sm:text-sm font-medium text-amber-950 dark:text-[#F8FAFC]">
            Kính chào công dân <span className="font-bold">{user.fullName}</span> · Hộ khẩu{' '}
            <span className="font-mono font-bold text-[#991B1B] dark:text-amber-400">{household.code}</span> tại Tổ dân phố 5 - Phường Thiên Hương.
          </p>
        </div>
      </div>

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-stone-900 dark:text-[#F8FAFC]">
            Hồ sơ hộ gia đình
          </h2>
          <p className="mt-1 text-sm text-stone-500 dark:text-[#94A3B8]">
            Thẻ hộ gia đình số và danh sách nhân khẩu đang cư trú tại Tổ dân phố 5 - Phường Thiên Hương.
          </p>
        </div>
        {members.length > 0 && (
          <button
            type="button"
            onClick={() => openDrawer()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#EF4444] text-white shadow-xs dark:shadow-lg dark:shadow-red-950/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Edit3 className="w-4 h-4" />
            Cập nhật thông tin cá nhân
          </button>
        )}
      </div>

      {/* Digital Household Card */}
      <section
        aria-label="Thẻ hộ gia đình số"
        className="relative overflow-hidden rounded-[14px] bg-gradient-to-br from-[#7F1D1D] via-[#991B1B] to-[#7C2D12] text-white border border-amber-400/30 shadow-lg p-6 sm:p-7"
      >
        {/* Subtle geometric mesh accent */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-0 h-full w-1/2 opacity-[0.07]"
          viewBox="0 0 400 300"
          fill="none"
        >
          <defs>
            <pattern id="hh-card-grid" width="28" height="28" patternUnits="userSpaceOnUse">
              <path d="M 28 0 L 0 0 0 28" stroke="white" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="400" height="300" fill="url(#hh-card-grid)" />
        </svg>

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-5 flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-amber-300/25 text-xs font-medium text-amber-100">
                <ShieldCheck className="w-3.5 h-3.5 text-[#F59E0B]" />
                Sổ hộ khẩu điện tử · TDP 5
              </span>
              <span className="px-2.5 py-1 rounded-full bg-amber-400/15 border border-amber-300/30 text-xs font-medium text-amber-200">
                {household.residencyType}
              </span>
              <span className="font-mono text-xs font-semibold text-amber-100/90 tabular-nums">
                Mã hộ: {household.code}
              </span>
            </div>

            <div>
              <p className="text-xs text-red-100/80">Chủ hộ đại diện</p>
              <h3 className="mt-0.5 text-2xl sm:text-3xl font-bold tracking-tight text-white">
                {household.headName}
              </h3>
              <p className="mt-2 text-sm text-red-50/90 flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
                <span>{household.address}</span>
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-white/15">
              <div>
                <p className="text-[11px] text-red-100/75">Số nhà</p>
                <p className="mt-0.5 text-sm font-semibold text-white">
                  {household.houseNumber || '—'}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-red-100/75">Điện thoại hộ</p>
                <p className="mt-0.5 text-sm font-mono font-semibold text-white tabular-nums">
                  {household.phone || '—'}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-red-100/75">Nhân khẩu</p>
                <p className="mt-0.5 text-sm font-mono font-semibold text-white tabular-nums">
                  {members.length} thành viên
                </p>
              </div>
              <div>
                <p className="text-[11px] text-red-100/75">VNeID mức 2</p>
                <p className="mt-0.5 text-sm font-mono font-semibold text-amber-300 tabular-nums">
                  {vneidLevel2Count}/{members.length} ({vneidPercent}%)
                </p>
              </div>
            </div>
          </div>

          {/* QR Verification Block */}
          <div className="flex lg:flex-col items-center gap-4 lg:gap-2.5 bg-black/20 border border-amber-300/25 rounded-2xl p-4 shrink-0 self-start lg:self-center">
            <div className="p-1.5 rounded-xl bg-white shadow-sm">
              <QrSvg value={`TDP5:${household.code}:${household.id}`} size={86} />
            </div>
            <div className="lg:text-center">
              <p className="text-xs font-semibold text-white">Mã định danh hộ</p>
              <p className="text-[11px] font-mono text-amber-300 tabular-nums mt-0.5">
                {household.code}
              </p>
              <p className="text-[10px] text-red-100/75 mt-1 max-w-[130px]">
                Dùng khi đối chiếu hồ sơ tại Tổ dân phố 5
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* VNeID Readiness Strip */}
      {members.length > 0 && (
        <div className="rounded-xl bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm dark:shadow-xl dark:shadow-black/40">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 border border-transparent dark:border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-stone-900 dark:text-[#F8FAFC]">
                Tiến độ định danh điện tử VNeID mức 2 của hộ
              </p>
              <p className="text-xs text-stone-500 dark:text-[#94A3B8]">
                <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {vneidLevel2Count} / {members.length}
                </span>{' '}
                thành viên đã hoàn tất định danh mức 2
              </p>
            </div>
          </div>
          <div className="w-full sm:w-52 space-y-1">
            <div className="h-2 rounded-full bg-stone-100 dark:bg-[#1E293B] overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${vneidPercent}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* HR-Style Members Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#B91C1C] dark:text-amber-400" />
            <h3 className="text-base font-semibold text-stone-900 dark:text-[#F8FAFC]">
              Danh sách thành viên trong hộ ({members.length})
            </h3>
          </div>
        </div>

        {sortedMembers.length === 0 ? (
          <div className="rounded-xl bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 p-8 text-center text-sm text-stone-500 dark:text-[#94A3B8]">
            Chưa có dữ liệu nhân khẩu trong hộ gia đình này.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sortedMembers.map((member) => {
              const isHead = member.relationship === 'Chủ hộ';
              const isCurrentUser = member.cccd === user.cccd;
              return (
                <article
                  key={member.id}
                  className={`rounded-2xl bg-white dark:bg-[#131926] border dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] p-5 flex flex-col justify-between gap-4 transition-colors shadow-sm dark:shadow-xl dark:shadow-black/40 ${
                    isHead
                      ? 'border-amber-300/90 dark:border-amber-500/40 ring-1 ring-amber-500/15'
                      : 'border-[#E7E5E4] dark:border-slate-800/90'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                            isHead
                              ? 'bg-gradient-to-br from-[#B91C1C] to-[#D97706] text-white shadow-xs'
                              : 'bg-[#F8F7F4] dark:bg-[#0D121C] border border-[#E7E5E4] dark:border-slate-800/80 text-stone-600 dark:text-slate-300'
                          }`}
                        >
                          {isHead ? (
                            <Award className="w-5 h-5" />
                          ) : (
                            <UserIcon className="w-5 h-5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h4 className="text-base font-semibold text-stone-900 dark:text-[#F8FAFC] truncate">
                              {member.fullName}
                            </h4>
                            {isHead && (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-[#B45309] border border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30">
                                Chủ hộ
                              </span>
                            )}
                            {isCurrentUser && (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30">
                                Tài khoản của bạn
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-stone-500 dark:text-[#94A3B8] mt-0.5">
                            {member.relationship}
                            {member.gender ? ` · ${member.gender}` : ''}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => openDrawer(member)}
                        className="p-2 rounded-lg text-stone-400 dark:text-[#94A3B8] hover:text-[#B91C1C] hover:bg-red-50 dark:hover:text-amber-400 dark:hover:bg-amber-500/15 transition-colors shrink-0 cursor-pointer"
                        title="Cập nhật liên hệ thành viên"
                        aria-label={`Chỉnh sửa thông tin ${member.fullName}`}
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="mt-4 pt-4 border-t border-stone-100 dark:border-slate-800/80 grid grid-cols-2 gap-y-3 gap-x-4 text-sm">
                      <div className="flex items-center gap-2 text-stone-600 dark:text-slate-300">
                        <Calendar className="w-3.5 h-3.5 text-stone-400 dark:text-[#64748B] shrink-0" />
                        <span className="tabular-nums">{formatDateVN(member.dob)}</span>
                      </div>
                      <div className="flex items-center gap-2 text-stone-600 dark:text-slate-300">
                        <CreditCard className="w-3.5 h-3.5 text-stone-400 dark:text-[#64748B] shrink-0" />
                        <span className="font-mono text-xs tabular-nums">
                          {member.cccd || '—'}
                        </span>
                      </div>
                      <div className="col-span-2 flex items-center gap-2 text-stone-600 dark:text-slate-300">
                        <Briefcase className="w-3.5 h-3.5 text-stone-400 dark:text-[#64748B] shrink-0" />
                        <span>{member.occupation || 'Chưa cập nhật nghề nghiệp'}</span>
                      </div>
                      {member.phone && (
                        <div className="flex items-center gap-2 text-stone-600 dark:text-slate-300">
                          <Phone className="w-3.5 h-3.5 text-stone-400 dark:text-[#64748B] shrink-0" />
                          <span className="font-mono text-xs tabular-nums">
                            {member.phone}
                          </span>
                        </div>
                      )}
                      {member.email && (
                        <div className="flex items-center gap-2 text-stone-600 dark:text-slate-300 min-w-0">
                          <Mail className="w-3.5 h-3.5 text-stone-400 dark:text-[#64748B] shrink-0" />
                          <span className="text-xs truncate">{member.email}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-stone-100 dark:border-slate-800/80 flex flex-wrap items-center gap-2">
                    <MemberResidencyBadge
                      status={
                        member.residencyStatus ??
                        (household.residencyType === 'Tạm trú' ? 'Tạm trú' : 'Thường trú')
                      }
                    />
                    <VNeIDStatusBadge status={member.vneidStatus} />
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Update Personal Info Slide-over Drawer */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Cập nhật thông tin cá nhân"
        subtitle="Chỉnh sửa số điện thoại, email và nghề nghiệp hiện tại của thành viên trong hộ."
      >
        <form onSubmit={handleSave} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
              Chọn thành viên cần cập nhật
            </label>
            <select
              value={selectedMemberId}
              onChange={(e) => handleSelectMemberChange(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
            >
              {sortedMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName} ({m.relationship})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
              Số điện thoại liên hệ
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Nhập số điện thoại liên hệ"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
              Email cá nhân
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Nhập địa chỉ email"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
              Nghề nghiệp / Nơi công tác
            </label>
            <input
              type="text"
              required
              value={occupation}
              onChange={(e) => setOccupation(e.target.value)}
              placeholder="Nhập nghề nghiệp hiện tại"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
            />
          </div>

          <div className="pt-4 border-t border-[#E7E5E4] dark:border-slate-800/80 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-medium text-stone-700 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800/70 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#EF4444] text-white disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        </form>
      </Drawer>
    </div>
  );
};
