import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  ChevronDown,
  ChevronRight,
  KeyRound,
  LayoutGrid,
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
import { OfflineIndicator, PWAInstallButton } from '@/src/components/ui/PWAInstallButton';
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
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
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
  const currentPageLabel =
    !isAdmin && activeTab === 'personal' ? 'Hồ sơ cá nhân' : currentNav?.label;

  const primaryIds = isAdmin
    ? ['overview', 'residents', 'fees', 'emergency']
    : ['profile', 'fees', 'services', 'emergency'];

  const bottomNavItems = primaryIds
    .map((id) => navItems.find((n) => n.id === id))
    .filter((item): item is NavItem => Boolean(item));

  const secondaryBadgeCount = navItems
    .filter((item) => !primaryIds.includes(item.id))
    .reduce((sum, item) => sum + (item.badgeCount || 0), 0);

  const isSecondaryTabActive = !primaryIds.includes(activeTab);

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
      <OfflineIndicator />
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

        {/* Bottom Official Unit Card + PWA Install */}
        <div className="p-3 border-t border-slate-800/80 space-y-2.5">
          {!sidebarCollapsed && <PWAInstallButton variant="sidebar" />}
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
        <header className="sticky top-0 z-20 pt-safe bg-white/85 dark:bg-[#090D16]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/90">
          <div className="h-14 md:h-16 px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {/* Tablet Hamburger Drawer Trigger (hidden on mobile where Bottom Nav is used, hidden on desktop lg+) */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="hidden md:inline-flex lg:hidden items-center justify-center min-w-[40px] min-h-[40px] -ml-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                aria-label="Mở menu điều hướng"
              >
                <Menu className="w-5 h-5" />
              </button>

              {/* Mobile Compact Brand Badge */}
              <div className="md:hidden w-8 h-8 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#0D9488] flex items-center justify-center text-white shadow-xs shrink-0">
                <Shield className="w-4 h-4" />
              </div>

              {/* Hierarchical Breadcrumb / Mobile Current Page Title */}
              <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm min-w-0">
                <span className="hidden md:inline text-slate-500 dark:text-slate-400 truncate">
                  Tổ dân phố 5 - P. Thiên Hương
                </span>
                <ChevronRight className="hidden md:inline w-3.5 h-3.5 text-slate-300 dark:text-slate-700 shrink-0" />
                <span className="hidden md:inline text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  {isAdmin ? 'Quản trị' : 'Cư dân'}
                </span>
                <ChevronRight className="hidden md:inline w-3.5 h-3.5 text-slate-300 dark:text-slate-700 shrink-0" />
                <div className="min-w-0">
                  <p className="md:hidden text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 truncate leading-none mb-0.5">
                    Tổ dân phố 5
                  </p>
                  <h1 className="text-sm md:text-sm font-semibold text-slate-900 dark:text-slate-100 truncate leading-tight">
                    {currentPageLabel}
                  </h1>
                </div>
              </nav>
            </div>

            {/* Right Utilities Cluster */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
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

              {/* Tablet Quick Search button (Mobile search is inside Bottom Sheet Menu) */}
              <button
                type="button"
                onClick={() => setCommandOpen(true)}
                className="hidden md:inline-flex lg:hidden items-center justify-center min-w-[40px] min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Tìm kiếm nhanh"
              >
                <Search className="w-4 h-4" />
              </button>

              {/* Actionable Notification Bell */}
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => setNotifOpen((prev) => !prev)}
                  className="relative min-w-[44px] min-h-[44px] md:min-w-[38px] md:min-h-[38px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  aria-label="Thông báo công việc cần xử lý"
                  title="Thông báo & việc cần xử lý"
                >
                  <Bell className="w-4.5 h-4.5 md:w-4 md:h-4" />
                  {totalActionableCount > 0 && (
                    <span className="absolute top-1 right-1 md:-top-1 md:-right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#2563EB] text-white text-[10px] font-mono font-bold tabular-nums flex items-center justify-center ring-2 ring-white dark:ring-[#090D16]">
                      {totalActionableCount > 99 ? '99+' : totalActionableCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="animate-modal-in fixed left-3 right-3 top-[4rem] sm:left-auto sm:top-auto sm:absolute sm:right-0 sm:mt-2 sm:w-80 rounded-[14px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xl ring-1 ring-slate-900/5 dark:ring-white/5 overflow-hidden z-40">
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

            {/* Light / Dark Toggle (Desktop/Tablet header; on mobile lives inside Bottom Sheet Menu) */}
            <button
              type="button"
              onClick={onToggleTheme}
              className="hidden md:inline-flex items-center justify-center min-w-[38px] min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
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
                className="flex items-center gap-2 pl-1.5 pr-2 py-1 min-h-[44px] md:min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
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
                <div className="animate-modal-in absolute right-0 mt-2 w-64 rounded-[14px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xl ring-1 ring-slate-900/5 dark:ring-white/5 py-1.5 z-40">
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
                      className="w-full min-h-[42px] flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-left cursor-pointer"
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
                    className="w-full min-h-[42px] flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-left cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4 text-slate-400" />
                    Đổi mật khẩu
                  </button>
                  <div className="px-3 py-1.5 border-t border-slate-100 dark:border-slate-800">
                    <PWAInstallButton
                      variant="sheet"
                      onDone={() => setUserMenuOpen(false)}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      onLogout();
                    }}
                    className="w-full min-h-[42px] flex items-center gap-2.5 px-4 py-2 text-sm text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors text-left cursor-pointer border-t border-slate-100 dark:border-slate-800"
                  >
                    <LogOut className="w-4 h-4" />
                    Đăng xuất
                  </button>
                </div>
              )}
            </div>
            </div>
          </div>
        </header>

        {/* Main Workspace Viewport */}
        <main className="flex-1 p-3.5 sm:p-6 lg:p-8 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] md:pb-10 lg:pb-12 max-w-[1400px] w-full mx-auto">
          <div key={activeTab} className="animate-view-enter">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Sticky Glassmorphism Bottom Navigation Bar (< 768px) */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/90 dark:bg-[#0B1120]/95 backdrop-blur-xl border-t border-slate-200/90 dark:border-slate-800/90 pb-safe shadow-[0_-4px_20px_-6px_rgba(15,23,42,0.12)]"
        aria-label="Điều hướng nhanh di động"
      >
        <div className="flex items-stretch justify-around px-1 py-1">
          {bottomNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === activeTab;
            const isDanger = item.highlight === 'danger';
            const displayLabel =
              !isAdmin && item.id === 'profile'
                ? 'Hộ gia đình'
                : !isAdmin && item.id === 'services'
                ? 'Dịch vụ'
                : isAdmin && item.id === 'residents'
                ? 'Dân cư'
                : isAdmin && item.id === 'emergency'
                ? 'Xử lý SOS'
                : item.shortLabel || item.label;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setMobileMoreOpen(false);
                  onSelectTab(item.id);
                }}
                className={`relative flex flex-col items-center justify-center min-h-[52px] px-1.5 rounded-xl min-w-0 flex-1 transition-colors active:scale-95 ${
                  isDanger
                    ? isActive
                      ? 'bg-rose-50 dark:bg-rose-950/50 text-[#DC2626] dark:text-rose-400'
                      : 'text-rose-600/85 dark:text-rose-400/90'
                    : isActive
                    ? 'bg-blue-50/90 dark:bg-blue-950/45 text-[#2563EB] dark:text-blue-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="mt-1 text-[10.5px] font-semibold truncate max-w-full leading-none">
                  {displayLabel}
                </span>
                {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                  <span
                    className={`absolute top-1 right-2 min-w-[16px] h-[16px] px-1 rounded-full text-[9px] font-mono font-bold text-white tabular-nums flex items-center justify-center ring-2 ring-white dark:ring-[#0B1120] ${
                      isDanger ? 'bg-[#DC2626]' : 'bg-[#2563EB]'
                    }`}
                  >
                    {item.badgeCount > 99 ? '99+' : item.badgeCount}
                  </span>
                )}
              </button>
            );
          })}

          {/* 5th Tab: Menu / Thêm (Resident) or Tất cả mục (Admin) */}
          <button
            type="button"
            onClick={() => setMobileMoreOpen(true)}
            className={`relative flex flex-col items-center justify-center min-h-[52px] px-1.5 rounded-xl min-w-0 flex-1 transition-colors active:scale-95 ${
              mobileMoreOpen || isSecondaryTabActive
                ? 'bg-blue-50/90 dark:bg-blue-950/45 text-[#2563EB] dark:text-blue-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <LayoutGrid className="w-5 h-5 shrink-0" />
            <span className="mt-1 text-[10.5px] font-semibold truncate max-w-full leading-none">
              {isAdmin ? 'Tất cả mục' : 'Menu / Thêm'}
            </span>
            {secondaryBadgeCount > 0 && (
              <span className="absolute top-1 right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-[#2563EB] text-white text-[9px] font-mono font-bold tabular-nums flex items-center justify-center ring-2 ring-white dark:ring-[#0B1120]">
                {secondaryBadgeCount > 99 ? '99+' : secondaryBadgeCount}
              </span>
            )}
          </button>
        </div>
      </nav>

      {/* Mobile Bottom Sheet Menu ("Menu / Thêm" & "Tất cả mục") */}
      {mobileMoreOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 flex items-end bg-[#0B1120]/65 backdrop-blur-[3px]"
          onClick={() => setMobileMoreOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={isAdmin ? 'Tất cả chức năng quản trị' : 'Menu chức năng cư dân'}
        >
          <div
            className="animate-sheet-up w-full max-h-[88dvh] rounded-t-2xl bg-white dark:bg-[#111827] border-t border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-center pt-2.5 pb-1 shrink-0">
              <span className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700" aria-hidden="true" />
            </div>

            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.fullName}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-xl object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#0D9488] text-white text-sm font-bold flex items-center justify-center shrink-0">
                    {initials}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {user.fullName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {roleLabel}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMoreOpen(false)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Đóng menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
              {/* Quick Search Trigger */}
              <button
                type="button"
                onClick={() => {
                  setMobileMoreOpen(false);
                  setCommandOpen(true);
                }}
                className="w-full min-h-[44px] flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-100/90 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                <span className="flex items-center gap-2.5">
                  <Search className="w-4 h-4 text-[#2563EB] dark:text-blue-400" />
                  Tìm kiếm nhanh hồ sơ, khoản thu, sổ tay...
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>

              {/* All Modules Grid */}
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
                  {isAdmin ? 'Toàn bộ phân hệ Quản trị' : 'Tất cả mục Cư dân'}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = item.id === activeTab;
                    const isDanger = item.highlight === 'danger';
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelectTab(item.id);
                          setMobileMoreOpen(false);
                        }}
                        className={`relative min-h-[54px] flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left transition-all active:scale-[0.98] ${
                          isDanger
                            ? isActive
                              ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300'
                              : 'bg-rose-50/50 dark:bg-rose-950/20 border-rose-200/70 dark:border-rose-900/50 text-rose-700 dark:text-rose-300'
                            : isActive
                            ? 'bg-blue-50 dark:bg-blue-950/45 border-blue-300 dark:border-blue-700 text-[#2563EB] dark:text-blue-300'
                            : 'bg-slate-50/70 dark:bg-slate-900/70 border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        <Icon className="w-4.5 h-4.5 shrink-0" />
                        <span className="text-xs font-semibold leading-snug line-clamp-2 flex-1">
                          {item.label}
                        </span>
                        {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                          <span
                            className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold text-white tabular-nums shrink-0 ${
                              isDanger ? 'bg-[#DC2626]' : 'bg-[#2563EB]'
                            }`}
                          >
                            {item.badgeCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* App Settings, PWA Install & Account Controls */}
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <PWAInstallButton
                  variant="sheet"
                  onDone={() => setMobileMoreOpen(false)}
                />

                {!isAdmin && (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMoreOpen(false);
                        onSelectTab('personal');
                      }}
                      className={`min-h-[46px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-colors ${
                        activeTab === 'personal'
                          ? 'bg-blue-50 dark:bg-blue-950/45 border-blue-300 dark:border-blue-700 text-[#2563EB] dark:text-blue-300'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <UserIcon className="w-4 h-4 text-[#2563EB] dark:text-blue-400" />
                      <span>Hồ sơ cá nhân</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMobileMoreOpen(false);
                        setPasswordModalOpen(true);
                      }}
                      className="min-h-[46px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      <KeyRound className="w-4 h-4 text-slate-500" />
                      <span>Đổi mật khẩu</span>
                    </button>
                  </div>
                )}

                <div className={isAdmin ? 'grid grid-cols-2 gap-2' : 'grid grid-cols-1 gap-2'}>
                  <button
                    type="button"
                    onClick={onToggleTheme}
                    className="min-h-[46px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    {theme === 'light' ? (
                      <>
                        <Moon className="w-4 h-4 text-indigo-500" />
                        <span>Chế độ Tối</span>
                      </>
                    ) : (
                      <>
                        <Sun className="w-4 h-4 text-amber-400" />
                        <span>Chế độ Sáng</span>
                      </>
                    )}
                  </button>

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMoreOpen(false);
                        setPasswordModalOpen(true);
                      }}
                      className="min-h-[46px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      <KeyRound className="w-4 h-4 text-slate-500" />
                      <span>Đổi mật khẩu</span>
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setMobileMoreOpen(false);
                    onLogout();
                  }}
                  className="w-full min-h-[46px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 text-sm font-semibold text-rose-600 dark:text-rose-400"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Đăng xuất tài khoản</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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
