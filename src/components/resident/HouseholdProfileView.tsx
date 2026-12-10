import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  Calendar,
  CreditCard,
  Edit3,
  Home,
  Mail,
  MapPin,
  Phone,
  User as UserIcon,
  Users,
} from 'lucide-react';
import { Household, Member, User } from '@/src/types/models';
import { formatDateVN } from '@/src/utils/formatters';
import { residentService } from '@/src/services/residentService';
import { Drawer } from '@/src/components/ui/Drawer';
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
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center">
        <Home className="w-10 h-10 text-slate-400 mx-auto mb-3" />
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          Chưa liên kết dữ liệu hộ gia đình
        </h2>
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          Mã hộ khẩu <span className="font-mono font-medium">{user.householdCode}</span> hiện chưa có trong sổ hộ khẩu điện tử. Vui lòng liên hệ Tổ trưởng để bổ sung.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            Hồ sơ hộ gia đình
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Thông tin sổ hộ khẩu điện tử và danh sách nhân khẩu đang cư trú tại Tổ dân phố 5 - Phường Thiên Hương.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openDrawer()}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap shrink-0"
        >
          <Edit3 className="w-4 h-4" />
          Cập nhật thông tin cá nhân
        </button>
      </div>

      {/* Household Summary Card */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Home className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                  {household.code}
                </span>
                <span aria-hidden="true">·</span>
                <span>{household.residencyType}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{members.length} nhân khẩu</span>
              </div>
              <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100">
                Hộ gia đình ông/bà {household.headName}
              </h3>
            </div>
          </div>
          <div className="text-sm text-slate-600 dark:text-slate-300 flex items-center gap-2">
            <Phone className="w-4 h-4 text-slate-400 shrink-0" />
            <span className="font-mono tabular-nums">{household.phone}</span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Mã hộ khẩu</p>
            <p className="mt-1 text-sm font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              {household.code}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Chủ hộ</p>
            <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
              {household.headName}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Loại hình cư trú</p>
            <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
              {household.residencyType}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Địa chỉ / Số nhà</p>
            <p className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100 flex items-start gap-1.5">
              <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <span>{household.address}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Members Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Thành viên trong hộ ({members.length})
            </h3>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {members.map((member) => (
            <div
              key={member.id}
              className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                      <UserIcon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {member.fullName}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {member.relationship}
                        {member.gender ? ` · ${member.gender}` : ''}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openDrawer(member)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:text-indigo-400 dark:hover:bg-indigo-950/50 transition-colors shrink-0"
                    title="Chỉnh sửa thông tin liên hệ"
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
                    <span className="font-mono text-xs tabular-nums">{member.cccd}</span>
                  </div>
                  <div className="col-span-2 flex items-center gap-2 text-slate-600 dark:text-slate-300">
                    <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{member.occupation || 'Chưa cập nhật'}</span>
                  </div>
                  {member.phone && (
                    <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="font-mono text-xs tabular-nums">{member.phone}</span>
                    </div>
                  )}
                  {member.email && (
                    <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300 min-w-0">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="text-xs truncate">{member.email}</span>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
                  <MemberResidencyBadge
                    status={
                      member.residencyStatus ??
                      (household.residencyType === 'Tạm trú' ? 'Tạm trú' : 'Thường trú')
                    }
                  />
                  <VNeIDStatusBadge status={member.vneidStatus} />
                </div>
              </div>
            </div>
          ))}
        </div>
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
              className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {members.map((m) => (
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
              className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
              className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
              className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-60"
            >
              {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        </form>
      </Drawer>
    </div>
  );
};
