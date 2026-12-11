import React, { useEffect, useRef, useState } from 'react';
import {
  Briefcase,
  Calendar,
  Camera,
  CheckCircle2,
  CreditCard,
  Home,
  KeyRound,
  Mail,
  Phone,
  ShieldCheck,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { Gender, Member, MemberResidencyStatus, User, VNeIDStatus } from '@/src/types/models';
import { authService } from '@/src/services/authService';
import { prepareAttachmentForFirestore } from '@/src/utils/formatters';
import {
  MemberResidencyBadge,
  VNeIDStatusBadge,
} from '@/src/components/ui/StatusIndicator';

interface PersonalProfileViewProps {
  user: User;
  linkedMember?: Member;
  onToast: (type: 'success' | 'error', message: string) => void;
}

const VNEID_OPTIONS: VNeIDStatus[] = [
  'Đã định danh mức 2',
  'Đã định danh mức 1',
  'Chưa định danh',
];

export const PersonalProfileView: React.FC<PersonalProfileViewProps> = ({
  user,
  linkedMember,
  onToast,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState(user.fullName || '');
  const [phone, setPhone] = useState(user.phone || linkedMember?.phone || '');
  const [email, setEmail] = useState(user.email || linkedMember?.email || '');
  const [dob, setDob] = useState(user.dob || linkedMember?.dob || '');
  const [gender, setGender] = useState<Gender>(user.gender || linkedMember?.gender || 'Nam');
  const [occupation, setOccupation] = useState(
    user.occupation || linkedMember?.occupation || ''
  );
  const [vneidStatus, setVneidStatus] = useState<VNeIDStatus>(
    user.vneidStatus || linkedMember?.vneidStatus || 'Chưa định danh'
  );
  const [avatarUrl, setAvatarUrl] = useState<string>(user.avatarUrl || '');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const residencyStatus: MemberResidencyStatus =
    user.residencyStatus || linkedMember?.residencyStatus || 'Thường trú';

  // Change password state
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwError, setPwError] = useState<string | null>(null);
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    setFullName(user.fullName || '');
    setPhone(user.phone || linkedMember?.phone || '');
    setEmail(user.email || linkedMember?.email || '');
    setDob(user.dob || linkedMember?.dob || '');
    setGender(user.gender || linkedMember?.gender || 'Nam');
    setOccupation(user.occupation || linkedMember?.occupation || '');
    setVneidStatus(user.vneidStatus || linkedMember?.vneidStatus || 'Chưa định danh');
    setAvatarUrl(user.avatarUrl || '');
  }, [user, linkedMember]);

  const initials = (fullName || user.fullName || 'CD')
    .split(' ')
    .slice(-2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onToast('error', 'Vui lòng chọn tệp hình ảnh (JPG, PNG, WEBP).');
      return;
    }

    setUploadingAvatar(true);
    try {
      const { dataUrl } = await prepareAttachmentForFirestore(file);
      setAvatarUrl(dataUrl);
      onToast('success', 'Đã nén ảnh đại diện (< 300KB). Nhấn "Lưu hồ sơ cá nhân" để hoàn tất.');
    } catch (err) {
      onToast(
        'error',
        err instanceof Error ? err.message : 'Không thể xử lý ảnh đại diện.'
      );
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      onToast('error', 'Họ và tên không được để trống.');
      return;
    }
    setSavingProfile(true);
    try {
      await authService.updatePersonalProfile(
        user.id,
        {
          fullName,
          phone,
          email,
          householdCode: user.householdCode,
          dob,
          gender,
          occupation,
          vneidStatus,
          avatarUrl,
        },
        linkedMember
      );
      onToast(
        'success',
        'Đã lưu hồ sơ cá nhân và đồng bộ sang sổ hộ khẩu Tổ dân phố 5.'
      );
    } catch {
      onToast('error', 'Không thể cập nhật hồ sơ cá nhân. Vui lòng thử lại.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    if (newPw !== confirmPw) {
      setPwError('Mật khẩu mới và xác nhận mật khẩu không khớp.');
      return;
    }
    setSavingPw(true);
    try {
      const res = await authService.changePassword(currentPw, newPw);
      if (!res.success) {
        setPwError(res.error || 'Đổi mật khẩu thất bại.');
        return;
      }
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
      onToast('success', 'Đã cập nhật mật khẩu đăng nhập thành công.');
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-stone-900 dark:text-[#F8FAFC]">
          Hồ sơ cá nhân cư dân
        </h2>
        <p className="mt-1 text-sm text-stone-500 dark:text-[#94A3B8]">
          Quản lý ảnh đại diện, thông tin liên hệ, trạng thái định danh VNeID và bảo mật tài khoản cá nhân.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Left Identity Summary & Avatar Card */}
        <div className="space-y-6">
          <section className="rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] shadow-sm dark:shadow-xl dark:shadow-black/40 p-6">
            <div className="flex flex-col items-center text-center">
              <div className="relative group">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={fullName || user.fullName}
                    referrerPolicy="no-referrer"
                    className="w-24 h-24 rounded-2xl object-cover border-2 border-[#E7E5E4] dark:border-slate-700/80 shadow-sm"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-[#B91C1C] to-[#D97706] text-white text-2xl font-bold flex items-center justify-center shadow-sm">
                    {initials}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingAvatar}
                  className="absolute -bottom-2 -right-2 w-9 h-9 rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#EF4444] text-white shadow-md flex items-center justify-center transition-colors cursor-pointer disabled:opacity-60"
                  title="Tải ảnh đại diện mới"
                >
                  <Camera className="w-4 h-4" />
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleAvatarChange}
              />

              <h3 className="mt-4 text-lg font-bold text-stone-900 dark:text-[#F8FAFC]">
                {user.fullName}
              </h3>
              <p className="text-xs text-stone-500 dark:text-[#94A3B8] mt-0.5">
                {user.email}
              </p>

              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Tài khoản đã xác thực
                </span>
                <MemberResidencyBadge status={residencyStatus} />
                <VNeIDStatusBadge status={vneidStatus} />
              </div>

              <div className="mt-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingAvatar}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium border border-[#E7E5E4] dark:border-slate-700/80 dark:bg-[#0D121C] text-stone-700 dark:text-slate-300 hover:bg-[#F8F7F4] dark:hover:bg-slate-800/70 cursor-pointer"
                >
                  {uploadingAvatar ? 'Đang nén ảnh...' : 'Đổi ảnh đại diện'}
                </button>
                {avatarUrl && (
                  <button
                    type="button"
                    onClick={() => setAvatarUrl('')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-600 dark:text-red-400 hover:bg-rose-50 dark:hover:bg-red-500/15 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Xóa ảnh
                  </button>
                )}
              </div>
              <p className="mt-2 text-[11px] text-stone-400 dark:text-[#64748B]">
                Ảnh tự động nén Base64 dưới 300KB lưu trực tiếp trên Firestore.
              </p>
            </div>

            <div className="mt-6 pt-5 border-t border-stone-100 dark:border-slate-800/80 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-stone-500 dark:text-[#94A3B8]">
                  <CreditCard className="w-4 h-4" />
                  Số CCCD
                </span>
                <span className="font-mono font-semibold text-stone-900 dark:text-[#F8FAFC] tabular-nums">
                  {user.cccd || 'Chưa cập nhật'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-stone-500 dark:text-[#94A3B8]">
                  <Home className="w-4 h-4" />
                  Mã hộ khẩu
                </span>
                <span className="font-mono font-semibold text-[#B91C1C] dark:text-amber-400 tabular-nums">
                  {user.householdCode || '—'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-stone-500 dark:text-[#94A3B8]">
                  <ShieldCheck className="w-4 h-4" />
                  Số nhà khai báo
                </span>
                <span className="font-medium text-stone-900 dark:text-[#F8FAFC] text-right">
                  {user.houseNumber || '—'}
                </span>
              </div>
            </div>
          </section>

          {/* Change Password Card */}
          <section className="rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] shadow-sm dark:shadow-xl dark:shadow-black/40 p-6">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-500/15 dark:border dark:border-amber-500/30 text-[#D97706] dark:text-amber-400 flex items-center justify-center">
                <KeyRound className="w-4.5 h-4.5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-stone-900 dark:text-[#F8FAFC]">
                  Bảo mật & Đổi mật khẩu
                </h3>
                <p className="text-xs text-stone-500 dark:text-[#94A3B8]">
                  Khuyến nghị đổi mật khẩu định kỳ 6 tháng
                </p>
              </div>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-3.5">
              {pwError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-red-500/10 border border-rose-200 dark:border-red-500/30 text-xs text-rose-700 dark:text-red-300">
                  {pwError}
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-stone-700 dark:text-slate-300 mb-1">
                  Mật khẩu hiện tại
                </label>
                <input
                  type="password"
                  required
                  value={currentPw}
                  onChange={(e) => setCurrentPw(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700 dark:text-slate-300 mb-1">
                  Mật khẩu mới
                </label>
                <input
                  type="password"
                  required
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700 dark:text-slate-300 mb-1">
                  Xác nhận mật khẩu mới
                </label>
                <input
                  type="password"
                  required
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
                />
              </div>
              <button
                type="submit"
                disabled={savingPw}
                className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold bg-stone-900 dark:bg-slate-800 hover:bg-stone-800 dark:hover:bg-slate-700 dark:border dark:border-slate-700/80 text-white transition-colors disabled:opacity-60 cursor-pointer"
              >
                {savingPw ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
              </button>
            </form>
          </section>
        </div>

        {/* Right Editable Personal Details Form */}
        <div className="xl:col-span-2">
          <section className="rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] shadow-sm dark:shadow-xl dark:shadow-black/40 p-6 sm:p-7">
            <div className="flex items-center justify-between gap-3 pb-5 border-b border-stone-100 dark:border-slate-800/80">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-500/15 dark:border dark:border-red-500/30 text-[#B91C1C] dark:text-amber-400 flex items-center justify-center">
                  <UserIcon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-stone-900 dark:text-[#F8FAFC]">
                    Thông tin công dân & Liên hệ
                  </h3>
                  <p className="text-xs text-stone-500 dark:text-[#94A3B8]">
                    Dữ liệu liên hệ được đồng bộ với hồ sơ nhân khẩu Tổ dân phố 5
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={handleSaveProfile} className="mt-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
                    Họ và tên
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
                    Số điện thoại
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-stone-400 dark:text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm font-mono text-stone-900 dark:text-[#F8FAFC] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
                    Ngày sinh
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-stone-400 dark:text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="date"
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
                    Giới tính
                  </label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as Gender)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
                  >
                    <option value="Nam">Nam</option>
                    <option value="Nữ">Nữ</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
                  Email liên hệ
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-stone-400 dark:text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Nhập địa chỉ email liên hệ"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
                    Nghề nghiệp / Nơi công tác
                  </label>
                  <div className="relative">
                    <Briefcase className="w-4 h-4 text-stone-400 dark:text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={occupation}
                      onChange={(e) => setOccupation(e.target.value)}
                      placeholder="Nhập nghề nghiệp hiện tại"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
                    Trạng thái định danh VNeID
                  </label>
                  <select
                    value={vneidStatus}
                    onChange={(e) => setVneidStatus(e.target.value as VNeIDStatus)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
                  >
                    {VNEID_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Read-only System Fields */}
              <div className="rounded-xl bg-[#F8F7F4] dark:bg-[#0D121C] border border-[#E7E5E4] dark:border-slate-800/80 p-4 space-y-3">
                <p className="text-xs font-semibold text-stone-700 dark:text-slate-300">
                  Thông tin định danh cố định (do Ban điều hành quản lý)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                  <div>
                    <p className="text-[11px] text-stone-500 dark:text-[#94A3B8] flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5" />
                      Email tài khoản
                    </p>
                    <p className="mt-0.5 font-medium text-stone-900 dark:text-[#F8FAFC] truncate">
                      {user.email}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-stone-500 dark:text-[#94A3B8] flex items-center gap-1">
                      <CreditCard className="w-3.5 h-3.5" />
                      Số CCCD
                    </p>
                    <p className="mt-0.5 font-mono font-semibold text-stone-900 dark:text-[#F8FAFC] tabular-nums">
                      {user.cccd || '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-stone-500 dark:text-[#94A3B8] flex items-center gap-1">
                      <Home className="w-3.5 h-3.5" />
                      Mã hộ / Số nhà
                    </p>
                    <p className="mt-0.5 font-mono font-semibold text-stone-900 dark:text-[#F8FAFC] tabular-nums">
                      {user.householdCode || '—'} · {user.houseNumber || '—'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#EF4444] text-white shadow-xs dark:shadow-lg dark:shadow-red-950/50 transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {savingProfile ? 'Đang lưu hồ sơ...' : 'Lưu hồ sơ cá nhân'}
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
};
