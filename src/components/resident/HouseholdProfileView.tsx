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
      <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 ring-1 ring-slate-900/[0.03] dark:ring-white/[0.03] p-10 text-center">
        <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-zinc-800 text-slate-400 mx-auto mb-3 flex items-center justify-center">
          <Home className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          Chưa liên kết dữ liệu hộ gia đình
        </h2>
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          Mã hộ khẩu <span className="font-mono font-semibold text-[#2563EB] dark:text-blue-400">{user.householdCode}</span> hiện chưa có trong sổ hộ khẩu điện tử. Vui lòng liên hệ Ban điều hành Tổ dân phố 5 để bổ sung.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Hồ sơ hộ gia đình
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Thẻ hộ gia đình số và danh sách nhân khẩu đang cư trú tại Tổ dân phố 5 - Phường Thiên Hương.
          </p>
        </div>
        {members.length > 0 && (
          <button
            type="button"
            onClick={() => openDrawer()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#2563EB] hover:bg-blue-700 text-white shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Edit3 className="w-4 h-4" />
            Cập nhật thông tin cá nhân
          </button>
        )}
      </div>

      {/* Digital Household Card */}
      <section
        aria-label="Thẻ hộ gia đình số"
        className="relative overflow-hidden rounded-[14px] bg-gradient-to-br from-[#0B1120] via-[#102042] to-[#0F334A] text-white border border-blue-500/25 shadow-lg p-6 sm:p-7"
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
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-indigo-100">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                Sổ hộ khẩu điện tử · TDP 5
              </span>
              <span className="px-2.5 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-xs font-medium text-indigo-200">
                {household.residencyType}
              </span>
              <span className="font-mono text-xs font-semibold text-zinc-300 tabular-nums">
                Mã hộ: {household.code}
              </span>
            </div>

            <div>
              <p className="text-xs text-zinc-400">Chủ hộ đại diện</p>
              <h3 className="mt-0.5 text-2xl sm:text-3xl font-bold tracking-tight text-white">
                {household.headName}
              </h3>
              <p className="mt-2 text-sm text-zinc-300 flex items-start gap-2">
                <MapPin className="w-4 h-4 text-indigo-300 shrink-0 mt-0.5" />
                <span>{household.address}</span>
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-white/10">
              <div>
                <p className="text-[11px] text-zinc-400">Số nhà</p>
                <p className="mt-0.5 text-sm font-semibold text-white">
                  {household.houseNumber || '—'}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-zinc-400">Điện thoại hộ</p>
                <p className="mt-0.5 text-sm font-mono font-semibold text-white tabular-nums">
                  {household.phone || '—'}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-zinc-400">Nhân khẩu</p>
                <p className="mt-0.5 text-sm font-mono font-semibold text-white tabular-nums">
                  {members.length} thành viên
                </p>
              </div>
              <div>
                <p className="text-[11px] text-zinc-400">VNeID mức 2</p>
                <p className="mt-0.5 text-sm font-mono font-semibold text-emerald-300 tabular-nums">
                  {vneidLevel2Count}/{members.length} ({vneidPercent}%)
                </p>
              </div>
            </div>
          </div>

          {/* QR Verification Block */}
          <div className="flex lg:flex-col items-center gap-4 lg:gap-2.5 bg-white/[0.06] border border-white/10 rounded-2xl p-4 shrink-0 self-start lg:self-center">
            <div className="p-1.5 rounded-xl bg-white shadow-sm">
              <QrSvg value={`TDP5:${household.code}:${household.id}`} size={86} />
            </div>
            <div className="lg:text-center">
              <p className="text-xs font-semibold text-white">Mã định danh hộ</p>
              <p className="text-[11px] font-mono text-indigo-200 tabular-nums mt-0.5">
                {household.code}
              </p>
              <p className="text-[10px] text-zinc-400 mt-1 max-w-[130px]">
                Dùng khi đối chiếu hồ sơ tại Tổ dân phố 5
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* VNeID Readiness Strip */}
      {members.length > 0 && (
        <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 ring-1 ring-slate-900/[0.03] dark:ring-white/[0.03] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Tiến độ định danh điện tử VNeID mức 2 của hộ
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {vneidLevel2Count} / {members.length}
                </span>{' '}
                thành viên đã hoàn tất định danh mức 2
              </p>
            </div>
          </div>
          <div className="w-full sm:w-52 space-y-1">
            <div className="h-2 rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden">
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
            <Users className="w-4 h-4 text-[#2563EB] dark:text-blue-400" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Danh sách thành viên trong hộ ({members.length})
            </h3>
          </div>
        </div>

        {sortedMembers.length === 0 ? (
          <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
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
                  className={`rounded-2xl bg-white dark:bg-[#111827] border p-5 flex flex-col justify-between gap-4 transition-colors ${
                    isHead
                      ? 'border-indigo-200 dark:border-indigo-900/70 ring-1 ring-indigo-500/10'
                      : 'border-slate-200 dark:border-slate-800 ring-1 ring-slate-900/[0.03] dark:ring-white/[0.03]'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                            isHead
                              ? 'bg-indigo-600 text-white shadow-xs'
                              : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-slate-300'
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
                            <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {member.fullName}
                            </h4>
                            {isHead && (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80 dark:bg-indigo-950/70 dark:text-indigo-300 dark:border-indigo-800/60">
                                Chủ hộ
                              </span>
                            )}
                            {isCurrentUser && (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60">
                                Tài khoản của bạn
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {member.relationship}
                            {member.gender ? ` · ${member.gender}` : ''}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => openDrawer(member)}
                        className="p-2 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:text-indigo-400 dark:hover:bg-indigo-950/50 transition-colors shrink-0 cursor-pointer"
                        title="Cập nhật liên hệ thành viên"
                        aria-label={`Chỉnh sửa thông tin ${member.fullName}`}
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-y-3 gap-x-4 text-sm">
                      <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                        <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="tabular-nums">{formatDateVN(member.dob)}</span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                        <CreditCard className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="font-mono text-xs tabular-nums">
                          {member.cccd || '—'}
                        </span>
                      </div>
                      <div className="col-span-2 flex items-center gap-2 text-slate-600 dark:text-slate-300">
                        <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{member.occupation || 'Chưa cập nhật nghề nghiệp'}</span>
                      </div>
                      {member.phone && (
                        <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                          <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="font-mono text-xs tabular-nums">
                            {member.phone}
                          </span>
                        </div>
                      )}
                      {member.email && (
                        <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300 min-w-0">
                          <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="text-xs truncate">{member.email}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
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
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Chọn thành viên cần cập nhật
            </label>
            <select
              value={selectedMemberId}
              onChange={(e) => handleSelectMemberChange(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-950 border border-slate-300 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            >
              {sortedMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName} ({m.relationship})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Số điện thoại liên hệ
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Nhập số điện thoại liên hệ"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-950 border border-slate-300 dark:border-zinc-700 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Email cá nhân
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Nhập địa chỉ email"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-950 border border-slate-300 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Nghề nghiệp / Nơi công tác
            </label>
            <input
              type="text"
              required
              value={occupation}
              onChange={(e) => setOccupation(e.target.value)}
              placeholder="Nhập nghề nghiệp hiện tại"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-950 border border-slate-300 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-[#2563EB] hover:bg-blue-700 text-white disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        </form>
      </Drawer>
    </div>
  );
};
