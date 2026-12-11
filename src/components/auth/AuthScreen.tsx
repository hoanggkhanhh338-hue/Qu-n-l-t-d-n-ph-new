import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  MessageSquareText,
  Moon,
  Newspaper,
  Shield,
  Sun,
  Users,
  Wallet,
} from 'lucide-react';
import { authService } from '@/src/services/authService';
import { User } from '@/src/types/models';

interface AuthScreenProps {
  pendingAccount: User | null;
  rejectedAccount: User | null;
  onClearAuthSession: () => Promise<void>;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  pendingAccount,
  rejectedAccount,
  onClearAuthSession,
  theme,
  onToggleTheme,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Login form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Register form state
  const [regFullName, setRegFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regCccd, setRegCccd] = useState('');
  const [regHouseholdCode, setRegHouseholdCode] = useState('');
  const [regHouseNumber, setRegHouseNumber] = useState('');
  const [regPassword, setRegPassword] = useState('');

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await authService.login(email, password);
      if (!res.success) {
        setError(res.error || 'Đăng nhập không thành công.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (regPassword.length < 6) {
      setError('Mật khẩu phải có tối thiểu 6 ký tự.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authService.registerResident({
        fullName: regFullName,
        email: regEmail,
        phone: regPhone,
        cccd: regCccd,
        householdCode: regHouseholdCode,
        houseNumber: regHouseNumber,
        password: regPassword,
      });

      if (!res.success) {
        setError(res.error || 'Đăng ký không thành công.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleBackToLogin = async () => {
    const lastEmail = pendingAccount?.email || rejectedAccount?.email || '';
    await onClearAuthSession();
    setMode('login');
    if (lastEmail) setEmail(lastEmail);
    setPassword('');
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#F8F7F4] dark:bg-[#121010] text-stone-900 dark:text-stone-100 flex flex-col lg:flex-row">
      {/* Left Civic Vermilion Panel */}
      <div className="lg:w-[48%] xl:w-[50%] relative overflow-hidden bg-gradient-to-br from-[#7F1D1D] via-[#8B1A1A] to-[#991B1B] text-white flex flex-col justify-between p-5 sm:p-10 lg:p-12 pt-safe lg:min-h-screen border-b lg:border-b-0 lg:border-r border-red-950/60">
        <img
          src="/src/assets/images/auth_civic_architecture_1796923714782.jpg"
          alt="Cổng thông tin Tổ dân phố 5 - Phường Thiên Hương"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-20 mix-blend-luminosity"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#7F1D1D]/95 via-[#7F1D1D]/85 to-[#991B1B]/75" />

        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#D97706] to-[#F59E0B] flex items-center justify-center shadow-sm ring-1 ring-amber-200/40 shrink-0">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-base font-bold tracking-tight text-white">
                Tổ dân phố 5
              </p>
              <p className="text-xs text-amber-200/90">Phường Thiên Hương</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-xl text-xs font-medium bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {theme === 'light' ? (
              <>
                <Moon className="w-3.5 h-3.5 text-amber-300" />
                Giao diện tối
              </>
            ) : (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-300" />
                Giao diện sáng
              </>
            )}
          </button>
        </div>

        <div className="relative z-10 my-5 lg:my-0 max-w-xl">
          <p className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F59E0B]/20 border border-[#F59E0B]/40 text-xs font-semibold text-[#FDE68A] mb-3 sm:mb-4">
            Cổng dịch vụ công số · Tổ dân phố 5 - Phường Thiên Hương
          </p>
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-white leading-tight [text-wrap:balance]">
            Nền tảng quản lý dân cư và điều hành cộng đồng số hóa
          </h1>
          <p className="hidden sm:block mt-4 text-sm sm:text-base text-red-100/90 leading-relaxed">
            Kênh kết nối chính thống giữa Ban điều hành Tổ dân phố 5 và các hộ gia đình trong công tác quản lý nhân khẩu, thu phí VietQR minh bạch, giải quyết phản ánh và công bố thông báo hành chính.
          </p>

          <div className="hidden sm:grid mt-8 grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="p-4 rounded-xl bg-black/20 backdrop-blur-sm border border-[#F59E0B]/25">
              <Users className="w-4.5 h-4.5 text-[#FCD34D] mb-2" />
              <p className="text-sm font-semibold text-white">Hồ sơ hộ khẩu & VNeID</p>
              <p className="mt-1 text-xs text-red-100/80 leading-relaxed">
                Quản trị nhân khẩu, trạng thái cư trú và mức định danh điện tử.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-black/20 backdrop-blur-sm border border-[#F59E0B]/25">
              <Wallet className="w-4.5 h-4.5 text-[#FCD34D] mb-2" />
              <p className="text-sm font-semibold text-white">Thu phí VietQR</p>
              <p className="mt-1 text-xs text-red-100/80 leading-relaxed">
                Tính định mức chính xác theo hộ/nhân khẩu, đối soát biên lai điện tử.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-black/20 backdrop-blur-sm border border-[#F59E0B]/25">
              <MessageSquareText className="w-4.5 h-4.5 text-[#FCD34D] mb-2" />
              <p className="text-sm font-semibold text-white">Phản ánh kiến nghị</p>
              <p className="mt-1 text-xs text-red-100/80 leading-relaxed">
                Tiếp nhận kiến nghị trực tuyến và cập nhật tiến độ xử lý minh bạch.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-black/20 backdrop-blur-sm border border-[#F59E0B]/25">
              <Newspaper className="w-4.5 h-4.5 text-[#FCD34D] mb-2" />
              <p className="text-sm font-semibold text-white">Bảng tin Phường & Tổ</p>
              <p className="mt-1 text-xs text-red-100/80 leading-relaxed">
                Ghim thông báo khẩn cấp, lịch họp và văn bản hành chính chính thức.
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 hidden lg:block text-xs text-amber-200/80">
          Ủy ban Nhân dân Phường Thiên Hương · Ban quản lý Tổ dân phố 5
        </div>
      </div>

      {/* Right Authentication Panel */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-10 lg:p-14 pb-safe">
        <div className="w-full max-w-md animate-view-enter">
          {pendingAccount ? (
            <div className="rounded-2xl bg-white dark:bg-[#1C1917] border border-[#E7E5E4] dark:border-[#2E2826] p-8 shadow-sm ring-1 ring-stone-900/[0.04] dark:ring-white/[0.04]">
              <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/60 flex items-center justify-center text-[#D97706] dark:text-amber-400 mb-5">
                <Clock className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-stone-900 dark:text-stone-100">
                Tài khoản đang chờ Ban quản lý Tổ dân phố phê duyệt
              </h2>
              <p className="mt-2.5 text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                Hồ sơ đăng ký của bạn đã được tiếp nhận. Sau khi Ban quản lý Tổ dân phố 5 - Phường Thiên Hương xác minh thông tin hộ khẩu, tài khoản sẽ được kích hoạt tự động.
              </p>

              <div className="mt-6 rounded-xl bg-[#F8F7F4] dark:bg-[#141211] border border-[#E7E5E4] dark:border-[#2E2826] p-4 space-y-2.5 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-stone-500 dark:text-stone-400">Họ và tên</span>
                  <span className="font-medium text-stone-900 dark:text-stone-100 text-right">
                    {pendingAccount.fullName}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-stone-500 dark:text-stone-400">Email</span>
                  <span className="font-medium text-stone-900 dark:text-stone-100 text-right truncate">
                    {pendingAccount.email}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-stone-500 dark:text-stone-400">Mã hộ khẩu</span>
                  <span className="font-mono font-medium text-stone-900 dark:text-stone-100 tabular-nums">
                    {pendingAccount.householdCode || '—'}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-stone-500 dark:text-stone-400">Số CCCD</span>
                  <span className="font-mono font-medium text-stone-900 dark:text-stone-100 tabular-nums">
                    {pendingAccount.cccd || '—'}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-stone-500 dark:text-stone-400">Trạng thái</span>
                  <span className="font-medium text-[#D97706] dark:text-amber-400">
                    Chờ phê duyệt
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleBackToLogin}
                className="mt-6 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium bg-[#B91C1C] hover:bg-[#991B1B] text-white transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Đăng xuất & Quay lại màn hình đăng nhập
              </button>
            </div>
          ) : rejectedAccount ? (
            <div className="rounded-2xl bg-white dark:bg-[#1C1917] border border-[#E7E5E4] dark:border-[#2E2826] p-8 shadow-sm ring-1 ring-stone-900/[0.04] dark:ring-white/[0.04]">
              <div className="w-12 h-12 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800/60 flex items-center justify-center text-[#B91C1C] dark:text-rose-400 mb-5">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-stone-900 dark:text-stone-100">
                Yêu cầu đăng ký chưa được phê duyệt
              </h2>
              <p className="mt-2.5 text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                {rejectedAccount.rejectionReason ||
                  'Thông tin đăng ký chưa trùng khớp với sổ hộ khẩu của Tổ dân phố 5 - Phường Thiên Hương. Vui lòng liên hệ Ban quản lý Tổ dân phố để kiểm tra lại.'}
              </p>

              <button
                type="button"
                onClick={handleBackToLogin}
                className="mt-6 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium bg-[#B91C1C] hover:bg-[#991B1B] text-white transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Quay lại màn hình đăng nhập
              </button>
            </div>
          ) : (
            <div className="rounded-[14px] bg-white dark:bg-[#1C1917] border border-[#E7E5E4] dark:border-[#2E2826] p-6 sm:p-8 shadow-sm ring-1 ring-stone-900/[0.04] dark:ring-white/[0.04]">
              {/* Segmented Switch */}
              <div className="grid grid-cols-2 p-1 rounded-xl bg-[#F8F7F4] dark:bg-[#141211] border border-[#E7E5E4] dark:border-[#2E2826] mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className={`min-h-[42px] px-4 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    mode === 'login'
                      ? 'bg-[#B91C1C] text-white shadow-sm'
                      : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
                  }`}
                >
                  Đăng nhập
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError(null);
                  }}
                  className={`min-h-[42px] px-4 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    mode === 'register'
                      ? 'bg-[#B91C1C] text-white shadow-sm'
                      : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
                  }`}
                >
                  Đăng ký cư dân
                </button>
              </div>

              {mode === 'login' ? (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-2xl font-bold text-stone-900 dark:text-stone-100 tracking-tight">
                      Đăng nhập hệ thống
                    </h2>
                    <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                      Tổ dân phố 5 - Phường Thiên Hương
                    </p>
                  </div>

                  {error && (
                    <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 text-sm text-rose-700 dark:text-rose-300">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}

                  <form onSubmit={handleLoginSubmit} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1.5">
                        Địa chỉ Email
                      </label>
                      <input
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Nhập email tài khoản"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#141211] border border-stone-300 dark:border-[#2E2826] text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-[#B91C1C] focus:border-[#B91C1C]"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1.5">
                        Mật khẩu
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          autoComplete="current-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Nhập mật khẩu"
                          className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-white dark:bg-[#141211] border border-stone-300 dark:border-[#2E2826] text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-[#B91C1C] focus:border-[#B91C1C]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 cursor-pointer"
                          aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#B91C1C] hover:bg-[#991B1B] text-white transition-colors disabled:opacity-60 cursor-pointer shadow-xs"
                    >
                      {submitting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Lock className="w-4 h-4" />
                      )}
                      {submitting ? 'Đang xác thực...' : 'Đăng nhập'}
                    </button>
                  </form>

                  <p className="text-xs text-stone-500 dark:text-stone-400 text-center pt-1">
                    Chưa có tài khoản cư dân? Chuyển sang tab{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('register');
                        setError(null);
                      }}
                      className="font-semibold text-[#B91C1C] dark:text-amber-400 hover:underline cursor-pointer"
                    >
                      Đăng ký cư dân
                    </button>{' '}
                    để gửi yêu cầu cấp quyền truy cập.
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-2xl font-bold text-stone-900 dark:text-stone-100 tracking-tight">
                      Đăng ký tài khoản cư dân
                    </h2>
                    <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                      Tài khoản mới mặc định ở trạng thái chờ duyệt cho đến khi Ban quản lý Tổ dân phố 5 - Phường Thiên Hương xác nhận.
                    </p>
                  </div>

                  {error && (
                    <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 text-sm text-rose-700 dark:text-rose-300">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}

                  <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                    <div>
                      <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                        Họ và tên
                      </label>
                      <input
                        type="text"
                        required
                        value={regFullName}
                        onChange={(e) => setRegFullName(e.target.value)}
                        placeholder="Nhập họ và tên đầy đủ"
                        className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#141211] border border-stone-300 dark:border-[#2E2826] text-sm focus:outline-none focus:ring-2 focus:ring-[#B91C1C]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                          Email
                        </label>
                        <input
                          type="email"
                          required
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          placeholder="Địa chỉ email"
                          className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#141211] border border-stone-300 dark:border-[#2E2826] text-sm focus:outline-none focus:ring-2 focus:ring-[#B91C1C]"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                          Số điện thoại
                        </label>
                        <input
                          type="tel"
                          required
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value)}
                          placeholder="Số điện thoại"
                          className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#141211] border border-stone-300 dark:border-[#2E2826] text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#B91C1C]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                        Số CCCD (12 chữ số)
                      </label>
                      <input
                        type="text"
                        required
                        value={regCccd}
                        onChange={(e) => setRegCccd(e.target.value)}
                        placeholder="Nhập 12 chữ số CCCD"
                        className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#141211] border border-stone-300 dark:border-[#2E2826] text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#B91C1C]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                          Mã hộ khẩu
                        </label>
                        <input
                          type="text"
                          required
                          value={regHouseholdCode}
                          onChange={(e) => setRegHouseholdCode(e.target.value)}
                          placeholder="Nhập mã hộ khẩu"
                          className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#141211] border border-stone-300 dark:border-[#2E2826] text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#B91C1C]"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                          Số nhà / Địa chỉ
                        </label>
                        <input
                          type="text"
                          required
                          value={regHouseNumber}
                          onChange={(e) => setRegHouseNumber(e.target.value)}
                          placeholder="Số nhà, ngõ/tổ"
                          className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#141211] border border-stone-300 dark:border-[#2E2826] text-sm focus:outline-none focus:ring-2 focus:ring-[#B91C1C]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                        Mật khẩu
                      </label>
                      <input
                        type="password"
                        required
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Tối thiểu 6 ký tự"
                        className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#141211] border border-stone-300 dark:border-[#2E2826] text-sm focus:outline-none focus:ring-2 focus:ring-[#B91C1C]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#B91C1C] hover:bg-[#991B1B] text-white transition-colors disabled:opacity-60 cursor-pointer shadow-xs"
                    >
                      {submitting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4" />
                      )}
                      {submitting ? 'Đang tạo tài khoản...' : 'Gửi yêu cầu đăng ký'}
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
