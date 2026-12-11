import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  ChevronDown,
  ChevronRight,
  KeyRound,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Shield,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  Announcement,
  FeeCampaign,
  HandbookArticle,
  Household,
  Member,
  User,
} from '@/src/types/models';
import { authService } from '@/src/services/authService';
import { Modal } from '@/src/components/ui/Modal';
import { CommandPalette } from '@/src/components/layout/CommandPalette';

export interface NavItem {
  id: string;
  label: string;
  shortLabel?: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeCount?: number;
  highlight?: 'danger' | 'default';
}

export interface HeaderNotificationItem {
  id: string;
  title: string;
  description: string;
  count: number;
  targetTab: string;
  tone?: 'danger' | 'default';
}

interface AppShellProps {
  user: User;
  navItems: NavItem[];
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onLogout: () => void;
  onToast: (type: 'success' | 'error', message: string) => void;
  hasSyncError?: boolean;
  notifications?: HeaderNotificationItem[];
  households?: Household[];
  members?: Member[];
  campaigns?: FeeCampaign[];
  announcements?: Announcement[];
  handbooks?: HandbookArticle[];
  onQuickSelectHousehold?: (householdId: string) => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  user,
  navItems,
  activeTab,
  onSelectTab,
  theme,
  onToggleTheme,
  onLogout,
  onToast,
  hasSyncError = false,
  notifications = [],
  households = [],
  members = [],
  campaigns = [],
  announcements = [],
  handbooks = [],
  onQuickSelectHousehold,
  children,
}) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSaving, setPwSaving] = useState(false);
  const [nowTime, setNowTime] = useState(() => new Date());

  const userMenuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setInterval(() => setNowTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleShortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentNav = navItems.find((item) => item.id === activeTab) ?? navItems[0];
  const isAdmin = user.role === 'admin';

  const totalActionableCount = notifications.reduce((acc, item) => acc + item.count, 0);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    if (newPw !== confirmPw) {
      setPwError('Mật khẩu mới và xác nhận mật khẩu không khớp.');
      return;
    }
    setPwSaving(true);
    try {
      const res = await authService.changePassword(currentPw, newPw);
      if (!res.success) {
        setPwError(res.error || 'Đổi mật khẩu thất bại.');
        return;
      }
      setPasswordModalOpen(false);
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
      onToast('success', 'Đã cập nhật mật khẩu tài khoản thành công.');
    } finally {
      setPwSaving(false);
    }
  };

  const roleLabel =
    isAdmin ? 'Ban điều hành · Tổ trưởng' : `Cư dân · ${user.householdCode || 'TDP 5'}`;

  const initials = user.fullName
    .split(' ')
    .slice(-2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  const formattedTime = new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(nowTime);

  const formattedDate = new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(nowTime);

  const renderNavButton = (item: NavItem, isMobile = false) => {
    const Icon = item.icon;
    const isActive = item.id === activeTab;
    const isDanger = item.highlight === 'danger';

    let itemClasses = '';
    if (isDanger) {
      itemClasses = isActive
        ? 'bg-gradient-to-r from-[#DC2626]/30 to-rose-700/20 text-white border border-rose-500/50 shadow-[0_0_20px_-6px_rgba(220,38,38,0.55)]'
        : 'text-rose-300 hover:bg-rose-950/60 hover:text-rose-200 border border-rose-900/40 bg-rose-950/25';
    } else {
      itemClasses = isActive
        ? 'bg-gradient-to-r from-[#2563EB]/25 via-[#2563EB]/15 to-[#0D9488]/20 text-white border border-[#2563EB]/45 shadow-[0_0_20px_-6px_rgba(37,99,235,0.45)]'
        : 'text-slate-400 hover:bg-slate-900/90 hover:text-slate-100 border border-transparent';
    }

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => {
          onSelectTab(item.id);
          if (isMobile) setMobileMenuOpen(false);
        }}
        title={!isMobile && sidebarCollapsed ? item.label : undefined}
        className={`relative w-full flex items-center ${
          !isMobile && sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-3'
        } gap-2.5 py-2.5 rounded-xl text-[13.5px] font-medium transition-all duration-150 text-left cursor-pointer ${itemClasses}`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <Icon
            className={`w-4 h-4 shrink-0 ${
              isDanger
                ? isActive
                  ? 'text-rose-300'
                  : 'text-rose-400'
                : isActive
                ? 'text-[#38BDF8]'
                : 'text-slate-500'
            }`}
          />
          {(isMobile || !sidebarCollapsed) && (
            <span className="truncate">{item.label}</span>
          )}
        </span>

        {(isMobile || !sidebarCollapsed) &&
          typeof item.badgeCount === 'number' &&
          item.badgeCount > 0 && (
            <span
              className={`px-1.5 py-0.5 rounded-md text-[11px] font-mono font-semibold tabular-nums shrink-0 ${
                isDanger
                  ? 'bg-rose-500/25 text-rose-200 border border-rose-500/40'
                  : 'bg-[#2563EB]/25 text-blue-200 border border-[#2563EB]/40'
              }`}
            >
              {item.badgeCount}
            </span>
          )}

        {!isMobile &&
          sidebarCollapsed &&
          typeof item.badgeCount === 'number' &&
          item.badgeCount > 0 && (
            <span
              className={`absolute top-1.5 right-1.5 w-2 h-2 rounded-full ${
                isDanger ? 'bg-rose-500' : 'bg-[#2563EB]'
              }`}
            />
          )}
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] dark:bg-[#090D16] text-slate-900 dark:text-slate-100 flex">
      {/* Deep Navy Slate Enterprise Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 bg-[#0B1120] text-slate-100 border-r border-slate-800/80 z-30 transition-[width] duration-200 ease-out ${
          sidebarCollapsed ? 'lg:w-[76px]' : 'lg:w-[272px]'
        }`}
      >
        {/* Brand Emblem Header */}
        <div className="h-16 px-4 flex items-center justify-between gap-2 border-b border-slate-800/80">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#0D9488] flex items-center justify-center text-white shadow-sm ring-1 ring-white/15 shrink-0">
              <Shield className="w-4.5 h-4.5" />
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <p className="text-sm font-bold text-white tracking-tight truncate">
                  Tổ dân phố 5
                </p>
                <p className="text-[11px] text-slate-400 truncate">
                  Phường Thiên Hương
                </p>
              </div>
            )}
          </div>
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors cursor-pointer shrink-0"
              title="Thu gọn thanh bên"
              aria-label="Thu gọn thanh bên"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Expand button when collapsed */}
        {sidebarCollapsed && (
          <div className="px-3 pt-3 flex justify-center">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              className="w-10 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors cursor-pointer"
              title="Mở rộng thanh bên"
              aria-label="Mở rộng thanh bên"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Quick Command Palette Trigger (Ctrl+K) */}
        <div className="px-3 pt-3">
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            title="Tìm kiếm nhanh (Ctrl + K)"
            className={`w-full flex items-center ${
              sidebarCollapsed ? 'justify-center px-0' : 'justify-between px-3'
            } py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-slate-200 text-xs transition-colors cursor-pointer`}
          >
            <span className="flex items-center gap-2 min-w-0">
              <Search className="w-3.5 h-3.5 shrink-0" />
              {!sidebarCollapsed && <span className="truncate">Tìm nhanh...</span>}
            </span>
            {!sidebarCollapsed && (
              <kbd className="px-1.5 py-0.5 rounded bg-[#0B1120] border border-slate-700/80 font-mono text-[10px] text-slate-400 shrink-0">
                Ctrl K
              </kbd>
            )}
          </button>
        </div>

        {/* Navigation Links */}
        <nav
          className="flex-1 px-3 py-4 space-y-1 overflow-y-auto scrollbar-thin"
          aria-label="Điều hướng chính"
        >
          {!sidebarCollapsed && (
            <p className="px-3 pb-1.5 text-[11px] font-medium text-slate-500">
              {isAdmin ? 'Bảng điều hành Quản trị' : 'Cổng dịch vụ Cư dân'}
            </p>
          )}
          {navItems.map((item) => renderNavButton(item, false))}
        </nav>

        {/* Bottom Official Unit Card */}
        <div className="p-3 border-t border-slate-800/80">
          {sidebarCollapsed ? (
            <div className="flex justify-center py-1" title="Tổ dân phố 5 - Phường Thiên Hương">
              <span className="text-[10px] font-mono font-semibold text-slate-400">TDP5</span>
            </div>
          ) : (
            <div className="px-3 py-2 rounded-xl bg-slate-900/80 border border-slate-800/80">
              <p className="text-xs font-semibold text-slate-200 truncate">
                Tổ dân phố 5 - P. Thiên Hương
              </p>
              <p className="text-[11px] text-slate-400 truncate mt-0.5">
                Cổng hành chính & Quản lý dân cư số
              </p>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-[#0B1120]/70 backdrop-blur-[2px]"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-76 max-w-[85vw] h-full bg-[#0B1120] text-slate-100 border-r border-slate-800 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#0D9488] flex items-center justify-center text-white">
                  <Shield className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-sm text-white truncate">Tổ dân phố 5</p>
                  <p className="text-[11px] text-slate-400 truncate">Phường Thiên Hương</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                aria-label="Đóng menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setCommandOpen(true);
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-400"
              >
                <span className="flex items-center gap-2">
                  <Search className="w-3.5 h-3.5" />
                  Tìm kiếm nhanh...
                </span>
                <kbd className="px-1.5 py-0.5 rounded bg-[#0B1120] border border-slate-700 font-mono text-[10px]">
                  Ctrl K
                </kbd>
              </button>
            </div>

            <nav className="flex-1 px-3 pb-4 space-y-1 overflow-y-auto">
              {navItems.map((item) => renderNavButton(item, true))}
            </nav>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-[padding] duration-200 ease-out ${
          sidebarCollapsed ? 'lg:pl-[76px]' : 'lg:pl-[272px]'
        }`}
      >
        {/* Sticky Glassmorphism Top Header */}
        <header className="sticky top-0 z-20 h-14 md:h-16 bg-white/80 dark:bg-[#090D16]/85 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/90 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Mở menu điều hướng"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Hierarchical Breadcrumb */}
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm min-w-0">
              <span className="hidden md:inline text-slate-500 dark:text-slate-400 truncate">
                Tổ dân phố 5 - P. Thiên Hương
              </span>
              <ChevronRight className="hidden md:inline w-3.5 h-3.5 text-slate-300 dark:text-slate-700 shrink-0" />
              <span className="hidden sm:inline text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {isAdmin ? 'Quản trị' : 'Cư dân'}
              </span>
              <ChevronRight className="hidden sm:inline w-3.5 h-3.5 text-slate-300 dark:text-slate-700 shrink-0" />
              <h1 className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                {currentNav?.label}
              </h1>
            </nav>
          </div>

          {/* Right Utilities Cluster */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Real-time Clock & Live Firestore Sync Indicator */}
            <div className="hidden xl:flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-slate-100/80 dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 text-xs">
              <span
                className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300"
                title="Trạng thái kết nối dữ liệu thời gian thực Cloud Firestore"
              >
                <span className="relative flex h-2 w-2">
                  {!hasSyncError && (
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  )}
                  <span
                    className={`relative inline-flex rounded-full h-2 w-2 ${
                      hasSyncError ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                  />
                </span>
                {hasSyncError ? 'Kiểm tra kết nối' : 'Đồng bộ trực tiếp'}
              </span>
              <span className="h-3 w-px bg-slate-300 dark:bg-slate-700" aria-hidden="true" />
              <span className="font-mono text-slate-600 dark:text-slate-400 tabular-nums">
                {formattedTime} · {formattedDate}
              </span>
            </div>

            {/* Quick Search button */}
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Tìm kiếm nhanh"
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Actionable Notification Bell */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label="Thông báo công việc cần xử lý"
                title="Thông báo & việc cần xử lý"
              >
                <Bell className="w-4 h-4" />
                {totalActionableCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#2563EB] text-white text-[10px] font-mono font-bold tabular-nums flex items-center justify-center ring-2 ring-white dark:ring-[#090D16]">
                    {totalActionableCount > 99 ? '99+' : totalActionableCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="animate-modal-in absolute right-0 mt-2 w-80 rounded-[14px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xl ring-1 ring-slate-900/5 dark:ring-white/5 overflow-hidden z-40">
                  <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {isAdmin ? 'Hạng mục cần điều hành' : 'Nhắc nhở hộ gia đình'}
                    </p>
                    <span className="text-[11px] font-mono font-semibold text-[#2563EB] dark:text-blue-400 tabular-nums">
                      {totalActionableCount} mục
                    </span>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-72 overflow-y-auto">
                    {notifications.length === 0 || totalActionableCount === 0 ? (
                      <div className="px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                        Không có công việc tồn đọng cần xử lý ngay.
                      </div>
                    ) : (
                      notifications
                        .filter((n) => n.count > 0)
                        .map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              onSelectTab(item.targetTab);
                            }}
                            className="w-full px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors flex items-start justify-between gap-3 cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p
                                className={`text-xs font-semibold ${
                                  item.tone === 'danger'
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : 'text-slate-900 dark:text-slate-100'
                                }`}
                              >
                                {item.title}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                {item.description}
                              </p>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold tabular-nums shrink-0 ${
                                item.tone === 'danger'
                                  ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300'
                                  : 'bg-blue-50 text-[#2563EB] dark:bg-blue-950/80 dark:text-blue-300'
                              }`}
                            >
                              {item.count}
                            </span>
                          </button>
                        ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Light / Dark Toggle */}
            <button
              type="button"
              onClick={onToggleTheme}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label={theme === 'light' ? 'Chuyển sang chế độ tối' : 'Chuyển sang chế độ sáng'}
              title={theme === 'light' ? 'Giao diện tối' : 'Giao diện sáng'}
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            {/* User Avatar Menu */}
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.fullName}
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 rounded-lg object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#2563EB] to-[#0D9488] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                    {initials}
                  </div>
                )}
                <div className="hidden sm:block text-left min-w-0 max-w-[165px]">
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {user.fullName}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {roleLabel}
                  </p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>

              {userMenuOpen && (
                <div className="animate-modal-in absolute right-0 mt-2 w-60 rounded-[14px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xl ring-1 ring-slate-900/5 dark:ring-white/5 py-1.5 z-40">
                  <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {user.fullName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {user.email}
                    </p>
                  </div>
                  {!isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onSelectTab('personal');
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-left cursor-pointer"
                    >
                      <UserIcon className="w-4 h-4 text-slate-400" />
                      Hồ sơ cá nhân
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      setPasswordModalOpen(true);
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-left cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4 text-slate-400" />
                    Đổi mật khẩu
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      onLogout();
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors text-left cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    Đăng xuất
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Workspace Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-12 max-w-[1400px] w-full mx-auto">
          <div key={activeTab} className="animate-view-enter">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-20 bg-white/90 dark:bg-[#0B1120]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 flex items-center justify-around px-1 py-1"
        aria-label="Điều hướng nhanh di động"
      >
        {navItems.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const isActive = item.id === activeTab;
          const isDanger = item.highlight === 'danger';
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`relative flex flex-col items-center justify-center py-1.5 px-2 rounded-lg min-w-0 flex-1 ${
                isDanger
                  ? 'text-rose-600 dark:text-rose-400'
                  : isActive
                  ? 'text-[#2563EB] dark:text-blue-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span className="mt-0.5 text-[10px] font-medium truncate max-w-full">
                {item.shortLabel || item.label}
              </span>
              {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                <span
                  className={`absolute top-1 right-2 px-1 rounded text-[9px] font-mono font-bold text-white tabular-nums ${
                    isDanger ? 'bg-[#DC2626]' : 'bg-[#2563EB]'
                  }`}
                >
                  {item.badgeCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Command Palette (Ctrl + K) */}
      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        navItems={navItems}
        isAdmin={isAdmin}
        households={households}
        members={members}
        campaigns={campaigns}
        announcements={announcements}
        handbooks={handbooks}
        onSelectTab={onSelectTab}
        onSelectHousehold={onQuickSelectHousehold}
      />

      {/* Change Password Modal */}
      <Modal
        open={passwordModalOpen}
        onClose={() => {
          setPasswordModalOpen(false);
          setPwError(null);
        }}
        title="Đổi mật khẩu tài khoản"
        subtitle="Cập nhật mật khẩu mới cho tài khoản đăng nhập của bạn."
      >
        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          {pwError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-sm text-rose-700 dark:text-rose-300">
              {pwError}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Mật khẩu hiện tại
            </label>
            <input
              type="password"
              required
              value={currentPw}
              onChange={(e) => setCurrentPw(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Mật khẩu mới
            </label>
            <input
              type="password"
              required
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              placeholder="Tối thiểu 6 ký tự"
              className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Xác nhận mật khẩu mới
            </label>
            <input
              type="password"
              required
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setPasswordModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={pwSaving}
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-[#2563EB] hover:bg-blue-700 text-white disabled:opacity-60 cursor-pointer"
            >
              {pwSaving ? 'Đang lưu...' : 'Lưu mật khẩu mới'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
