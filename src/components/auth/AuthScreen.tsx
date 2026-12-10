import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  MessageSquareText,
  Newspaper,
  ShieldCheck,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { ADMIN_EMAIL, authService } from '@/src/services/authService';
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

  const handleQuickAdmin = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const res = await authService.quickLoginAdmin();
      if (!res.success) {
        setEmail(ADMIN_EMAIL);
        setError(res.error || 'Không thể đăng nhập nhanh tài khoản Quản trị viên.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickResident = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const res = await authService.quickLoginResident();
      if (!res.success) {
        setEmail('nguyenvanan@gmail.com');
        setError(res.error || 'Không thể đăng nhập nhanh tài khoản Cư dân.');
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
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col lg:flex-row">
      {/* Left Informational & Civic Architecture Panel */}
      <div className="lg:w-[48%] xl:w-[50%] relative overflow-hidden bg-slate-900 text-white flex flex-col justify-between p-8 sm:p-12 lg:min-h-screen">
        <img
          src="/src/assets/images/auth_civic_architecture_1796923714782.jpg"
          alt="Trung tâm văn hóa cộng đồng Tổ dân phố 5"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/75 to-slate-900/60" />

        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center shadow-sm">
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-base font-semibold tracking-tight text-white">Tổ Dân Phố 5</p>
              <p className="text-xs text-slate-300">P. Dịch Vọng Hậu · Q. Cầu Giấy</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/20 text-white border border-white/15 transition-colors whitespace-nowrap shrink-0"
          >
            {theme === 'light' ? 'Giao diện tối' : 'Giao diện sáng'}
          </button>
        </div>

        <div className="relative z-10 my-10 lg:my-0 max-w-xl">
          <p className="text-sm font-medium text-indigo-300 mb-3">
            Cổng dịch vụ hành chính số cộng đồng
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white leading-tight [text-wrap:balance]">
            Kết nối Ban quản lý và từng hộ gia đình minh bạch, thuận tiện
          </h1>
          <p className="mt-4 text-base text-slate-300 leading-relaxed">
            Tra cứu thông tin nhân khẩu, thanh toán các khoản đóng góp định kỳ qua VietQR, gửi phản ánh hạ tầng trực tiếp và cập nhật thông báo mới nhất từ Tổ dân phố.
          </p>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-white/10 backdrop-blur-sm border border-white/10">
              <Users className="w-5 h-5 text-indigo-300 mb-2" />
              <p className="text-sm font-semibold text-white">Hồ sơ hộ gia đình</p>
              <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                Quản lý nhân khẩu thường trú, tạm trú và cập nhật thông tin liên hệ nhanh chóng.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-white/10 backdrop-blur-sm border border-white/10">
              <Wallet className="w-5 h-5 text-indigo-300 mb-2" />
              <p className="text-sm font-semibold text-white">Thu phí VietQR</p>
              <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                Tự động tính định mức theo hộ hoặc nhân khẩu, đối soát biên lai minh bạch.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-white/10 backdrop-blur-sm border border-white/10">
              <MessageSquareText className="w-5 h-5 text-indigo-300 mb-2" />
              <p className="text-sm font-semibold text-white">Phản ánh kiến nghị</p>
              <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                Theo dõi tiến độ xử lý 3 bước kèm phản hồi chính thức từ Tổ trưởng.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-white/10 backdrop-blur-sm border border-white/10">
              <Newspaper className="w-5 h-5 text-indigo-300 mb-2" />
              <p className="text-sm font-semibold text-white">Bảng tin công khai</p>
              <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                Tiếp nhận lịch họp, thông báo khẩn cấp và văn bản đính kèm kịp thời.
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-slate-400">
          Ban quản lý Tổ dân phố 5 · Nhà văn hóa Ngõ 68 Trần Thái Tông
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-14">
        <div className="w-full max-w-md">
          {pendingAccount ? (
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/60 flex items-center justify-center text-amber-600 dark:text-amber-400 mb-5">
                <Clock className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                Tài khoản đang chờ Ban quản lý Tổ dân phố phê duyệt
              </h2>
              <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Thông tin đăng ký của bạn đã được lưu trên hệ thống. Khi Tổ trưởng phê duyệt tài khoản, màn hình này sẽ tự động mở vào Cổng cư dân.
              </p>

              <div className="mt-6 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 space-y-2 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Họ và tên</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100 text-right">
                    {pendingAccount.fullName}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Email</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100 text-right truncate">
                    {pendingAccount.email}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Mã hộ khẩu</span>
                  <span className="font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                    {pendingAccount.householdCode}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Số CCCD</span>
                  <span className="font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                    {pendingAccount.cccd || '—'}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Trạng thái</span>
                  <span className="font-medium text-amber-600 dark:text-amber-400">
                    Chờ phê duyệt
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleBackToLogin}
                className="mt-6 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Đăng xuất & Quay lại màn hình đăng nhập
              </button>
            </div>
          ) : rejectedAccount ? (
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/60 flex items-center justify-center text-rose-600 dark:text-rose-400 mb-5">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                Yêu cầu đăng ký chưa được phê duyệt
              </h2>
              <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {rejectedAccount.rejectionReason ||
                  'Thông tin đăng ký chưa trùng khớp với sổ hộ khẩu của Tổ dân phố 5. Vui lòng liên hệ Tổ trưởng để kiểm tra lại.'}
              </p>

              <button
                type="button"
                onClick={handleBackToLogin}
                className="mt-6 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Quay lại màn hình đăng nhập
              </button>
            </div>
          ) : (
            <div>
              {/* Segmented Switch */}
              <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className={`py-2 px-4 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    mode === 'login'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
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
                  className={`py-2 px-4 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    mode === 'register'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  Đăng ký cư dân
                </button>
              </div>

              {mode === 'login' ? (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                      Đăng nhập hệ thống
                    </h2>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      Xác thực qua Firebase Authentication và đồng bộ dữ liệu thời gian thực.
                    </p>
                  </div>

                  {/* Quick 1-Click Role Access */}
                  <div className="space-y-2.5">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Truy cập nhanh theo vai trò
                    </p>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleQuickAdmin}
                      className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/30 transition-colors text-left disabled:opacity-60"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                          <ShieldCheck className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                            Vào với tư cách Quản trị viên (Tổ trưởng)
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {ADMIN_EMAIL} · Toàn quyền quản trị Tổ 5
                          </p>
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleQuickResident}
                      className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/30 transition-colors text-left disabled:opacity-60"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                          <UserCheck className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                            Vào với tư cách Cư dân (Hộ ông Nguyễn Văn An)
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            nguyenvanan@gmail.com · Mã hộ TDP5-001
                          </p>
                        </div>
                      </div>
                    </button>
                  </div>

                  <div className="relative flex items-center">
                    <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                    <span className="px-3 text-xs text-slate-400 dark:text-slate-500">
                      Hoặc đăng nhập bằng Email
                    </span>
                    <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                  </div>

                  {error && (
                    <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 text-sm text-rose-700 dark:text-rose-300">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}

                  <form onSubmit={handleLoginSubmit} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Email
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="nguyenvanan@gmail.com"
                        className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Mật khẩu
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••"
                          className="w-full px-3.5 py-2.5 pr-10 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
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
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors disabled:opacity-60"
                    >
                      {submitting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Lock className="w-4 h-4" />
                      )}
                      {submitting ? 'Đang xác thực...' : 'Đăng nhập'}
                    </button>
                  </form>
                </div>
              ) : (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                      Đăng ký tài khoản cư dân
                    </h2>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      Tài khoản mới mặc định ở trạng thái chờ duyệt cho đến khi Ban quản lý đối chiếu hộ khẩu.
                    </p>
                  </div>

                  {error && (
                    <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 text-sm text-rose-700 dark:text-rose-300">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}

                  <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Họ và tên
                      </label>
                      <input
                        type="text"
                        required
                        value={regFullName}
                        onChange={(e) => setRegFullName(e.target.value)}
                        placeholder="Ví dụ: Nguyễn Văn An"
                        className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                          Email
                        </label>
                        <input
                          type="email"
                          required
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          placeholder="email@gmail.com"
                          className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                          Số điện thoại
                        </label>
                        <input
                          type="tel"
                          required
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value)}
                          placeholder="0912 345 678"
                          className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Số CCCD (12 chữ số)
                      </label>
                      <input
                        type="text"
                        required
                        value={regCccd}
                        onChange={(e) => setRegCccd(e.target.value)}
                        placeholder="001072004512"
                        className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                          Mã hộ khẩu
                        </label>
                        <input
                          type="text"
                          required
                          value={regHouseholdCode}
                          onChange={(e) => setRegHouseholdCode(e.target.value)}
                          placeholder="TDP5-001"
                          className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                          Số nhà / Địa chỉ
                        </label>
                        <input
                          type="text"
                          required
                          value={regHouseNumber}
                          onChange={(e) => setRegHouseNumber(e.target.value)}
                          placeholder="Số 14, Ngõ 68"
                          className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Mật khẩu
                      </label>
                      <input
                        type="password"
                        required
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Tối thiểu 6 ký tự"
                        className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors disabled:opacity-60"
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
