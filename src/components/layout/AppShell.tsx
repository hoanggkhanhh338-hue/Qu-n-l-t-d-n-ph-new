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
import { OfflineIndicator } from '@/src/components/ui/PWAInstallButton';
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
  const prevTabRef = useRef(activeTab);

  useEffect(() => {
    if (prevTabRef.current !== activeTab) {
      prevTabRef.current = activeTab;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [activeTab]);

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
        ? 'bg-white text-[#B91C1C] dark:bg-red-500/20 dark:text-red-300 font-semibold border border-[#F59E0B] dark:border-red-500/40 shadow-sm dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]'
        : 'text-amber-100 hover:bg-amber-500/20 hover:text-white border border-amber-400/35 bg-amber-500/10 dark:text-amber-300 dark:bg-amber-500/10 dark:border-amber-500/25 dark:hover:bg-amber-500/20';
    } else {
      itemClasses = isActive
        ? 'bg-white text-[#991B1B] dark:bg-white/10 dark:text-[#F8FAFC] font-semibold border border-[#F59E0B]/50 dark:border-white/15 shadow-sm dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]'
        : 'text-red-100/90 hover:bg-white/10 hover:text-white border border-transparent dark:text-slate-300 dark:hover:bg-white/[0.06] dark:hover:text-white';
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
                  ? 'text-[#B91C1C] dark:text-red-400'
                  : 'text-[#FCD34D] dark:text-amber-400'
                : isActive
                ? 'text-[#991B1B] dark:text-amber-400'
                : 'text-red-200/80 dark:text-slate-400'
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
                isActive
                  ? 'bg-[#B91C1C] dark:bg-[#DC2626] text-white'
                  : isDanger
                  ? 'bg-[#F59E0B] text-[#7F1D1D] dark:bg-amber-500/20 dark:text-amber-300 dark:border dark:border-amber-500/30'
                  : 'bg-[#FEF9C3]/20 text-[#FEF3C7] border border-[#F59E0B]/40 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30'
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
                isActive ? 'bg-[#B91C1C] dark:bg-red-400' : 'bg-[#F59E0B]'
              }`}
            />
          )}
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-[#F8F7F4] dark:bg-[#0B0F17] text-stone-900 dark:text-[#F8FAFC] flex">
      <OfflineIndicator />
      {/* Vermilion Civic Red Sidebar (Light) / Burgundy-Slate Glass Sidebar (Dark) */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 bg-gradient-to-b from-[#7F1D1D] to-[#991B1B] dark:from-[#1A0D10] dark:to-[#111622] dark:backdrop-blur-md text-red-50 border-r border-red-950/60 dark:border-white/10 z-30 transition-[width] duration-200 ease-out ${
          sidebarCollapsed ? 'lg:w-[76px]' : 'lg:w-[272px]'
        }`}
      >
        {/* Brand Emblem Header */}
        <div className="h-16 px-4 flex items-center justify-between gap-2 border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#D97706] to-[#F59E0B] flex items-center justify-center text-white shadow-sm ring-1 ring-amber-200/40 shrink-0">
              <Shield className="w-4.5 h-4.5" />
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <p className="text-sm font-bold text-white tracking-tight truncate">
                  Tổ dân phố 5
                </p>
                <p className="text-[11px] text-amber-200/90 truncate">
                  Phường Thiên Hương
                </p>
              </div>
            )}
          </div>
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              className="p-1.5 rounded-lg text-red-200/80 dark:text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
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
              className="w-10 h-9 rounded-lg flex items-center justify-center text-red-200/85 dark:text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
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
            } py-2 rounded-xl bg-black/20 hover:bg-black/30 dark:bg-[#0D121C]/80 dark:hover:bg-[#0D121C] border border-white/15 dark:border-white/10 text-red-100/90 dark:text-slate-300 hover:text-white text-xs transition-colors cursor-pointer`}
          >
            <span className="flex items-center gap-2 min-w-0">
              <Search className="w-3.5 h-3.5 shrink-0 text-amber-300" />
              {!sidebarCollapsed && <span className="truncate">Tìm nhanh...</span>}
            </span>
            {!sidebarCollapsed && (
              <kbd className="px-1.5 py-0.5 rounded bg-[#7F1D1D] dark:bg-[#131926] border border-white/20 dark:border-slate-700/80 font-mono text-[10px] text-amber-200 shrink-0">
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
            <div className="px-3 pb-2 flex items-center justify-between gap-2">
              <p className="text-[11px] font-medium text-red-200/80 dark:text-[#94A3B8] truncate">
                {isAdmin ? 'Bảng điều hành' : 'Cổng dịch vụ công'}
              </p>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase bg-[#F59E0B]/20 text-[#FDE68A] border border-[#F59E0B]/40 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30 shrink-0">
                {isAdmin ? 'ADMIN' : 'CƯ DÂN'}
              </span>
            </div>
          )}
          {navItems.map((item) => renderNavButton(item, false))}
        </nav>

        {/* Bottom Official Unit Card */}
        <div className="p-3 border-t border-white/10">
          {sidebarCollapsed ? (
            <div className="flex justify-center py-1" title="Tổ dân phố 5 - Phường Thiên Hương">
              <span className="text-[10px] font-mono font-semibold text-amber-300">TDP5</span>
            </div>
          ) : (
            <div className="px-3 py-2 rounded-xl bg-black/20 dark:bg-white/[0.04] border border-white/10">
              <p className="text-xs font-semibold text-white truncate">
                Tổ dân phố 5 - P. Thiên Hương
              </p>
              <p className="text-[11px] text-red-100/80 dark:text-[#94A3B8] truncate mt-0.5">
                Cổng hành chính & Quản lý dân cư số
              </p>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-[#1C1917]/70 dark:bg-[#05080F]/75 backdrop-blur-[2px]"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-76 max-w-[85vw] h-full bg-gradient-to-b from-[#7F1D1D] to-[#991B1B] dark:from-[#1A0D10] dark:to-[#111622] dark:backdrop-blur-md text-red-50 border-r border-red-950/60 dark:border-white/10 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-16 px-4 flex items-center justify-between border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#D97706] to-[#F59E0B] flex items-center justify-center text-white ring-1 ring-amber-200/40">
                  <Shield className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-sm text-white truncate">Tổ dân phố 5</p>
                  <p className="text-[11px] text-amber-200/90 truncate">Phường Thiên Hương</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg text-red-200 dark:text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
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
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-black/20 dark:bg-[#0D121C]/80 border border-white/15 dark:border-white/10 text-xs text-red-100 dark:text-slate-300"
              >
                <span className="flex items-center gap-2">
                  <Search className="w-3.5 h-3.5 text-amber-300" />
                  Tìm kiếm nhanh...
                </span>
                <kbd className="px-1.5 py-0.5 rounded bg-[#7F1D1D] dark:bg-[#131926] border border-white/20 dark:border-slate-700/80 font-mono text-[10px] text-amber-200">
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
        <header className="sticky top-0 z-20 pt-safe bg-white/90 dark:bg-gradient-to-r dark:from-[#1A0D10]/90 dark:via-[#111622]/90 dark:to-[#111622]/90 backdrop-blur-md border-b border-[#E7E5E4] dark:border-white/10">
          <div className="h-14 md:h-16 px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {/* Tablet Hamburger Drawer Trigger */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="hidden md:inline-flex lg:hidden items-center justify-center min-w-[40px] min-h-[40px] -ml-1.5 rounded-lg text-stone-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-white/10 cursor-pointer shrink-0"
                aria-label="Mở menu điều hướng"
              >
                <Menu className="w-5 h-5" />
              </button>

              {/* Mobile Compact Brand Badge (Amber Gold) */}
              <div className="md:hidden w-8 h-8 rounded-xl bg-gradient-to-br from-[#D97706] to-[#F59E0B] flex items-center justify-center text-white shadow-xs shrink-0">
                <Shield className="w-4 h-4" />
              </div>

              {/* Hierarchical Breadcrumb / Mobile Current Page Title */}
              <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm min-w-0">
                <span className="hidden md:inline text-stone-500 dark:text-[#94A3B8] truncate">
                  Tổ dân phố 5 - P. Thiên Hương
                </span>
                <ChevronRight className="hidden md:inline w-3.5 h-3.5 text-stone-300 dark:text-slate-600 shrink-0" />
                <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider bg-amber-50 text-[#B45309] border border-amber-200/90 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30 whitespace-nowrap">
                  {isAdmin ? 'ADMIN' : 'CƯ DÂN'}
                </span>
                <ChevronRight className="hidden md:inline w-3.5 h-3.5 text-stone-300 dark:text-slate-600 shrink-0" />
                <div className="min-w-0">
                  <p className="md:hidden text-[10px] font-semibold uppercase tracking-wider text-[#B45309] dark:text-amber-400 truncate leading-none mb-0.5">
                    Tổ dân phố 5 · {isAdmin ? 'Admin' : 'Cư dân'}
                  </p>
                  <h1 className="text-sm font-semibold text-stone-900 dark:text-[#F8FAFC] truncate leading-tight">
                    {currentPageLabel}
                  </h1>
                </div>
              </nav>
            </div>

            {/* Right Utilities Cluster */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {/* Real-time Clock & Live Firestore Sync Indicator */}
              <div className="hidden xl:flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-[#F8F7F4] dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 text-xs dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
                <span
                  className="inline-flex items-center gap-1.5 font-medium text-stone-700 dark:text-[#F8FAFC]"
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
                <span className="h-3 w-px bg-stone-300 dark:bg-slate-700" aria-hidden="true" />
                <span className="font-mono text-stone-600 dark:text-[#94A3B8] tabular-nums">
                  {formattedTime} · {formattedDate}
                </span>
              </div>

              {/* Tablet Quick Search button */}
              <button
                type="button"
                onClick={() => setCommandOpen(true)}
                className="hidden md:inline-flex lg:hidden items-center justify-center min-w-[40px] min-h-[40px] rounded-xl border border-[#E7E5E4] dark:border-slate-800/90 bg-white dark:bg-[#131926] text-stone-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800/70 cursor-pointer"
                aria-label="Tìm kiếm nhanh"
              >
                <Search className="w-4 h-4" />
              </button>

              {/* Actionable Notification Bell */}
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => setNotifOpen((prev) => !prev)}
                  className="relative min-w-[44px] min-h-[44px] md:min-w-[38px] md:min-h-[38px] flex items-center justify-center rounded-xl border border-[#E7E5E4] dark:border-slate-800/90 bg-white dark:bg-[#131926] text-stone-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                  aria-label="Thông báo công việc cần xử lý"
                  title="Thông báo & việc cần xử lý"
                >
                  <Bell className="w-4.5 h-4.5 md:w-4 md:h-4" />
                  {totalActionableCount > 0 && (
                    <span className="absolute top-1 right-1 md:-top-1 md:-right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#B91C1C] dark:bg-[#DC2626] text-white text-[10px] font-mono font-bold tabular-nums flex items-center justify-center ring-2 ring-white dark:ring-[#111622]">
                      {totalActionableCount > 99 ? '99+' : totalActionableCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="animate-modal-in fixed left-3 right-3 top-[4rem] sm:left-auto sm:top-auto sm:absolute sm:right-0 sm:mt-2 sm:w-80 rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 shadow-xl dark:shadow-black/60 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] ring-1 ring-stone-900/5 dark:ring-white/5 overflow-hidden z-40">
                    <div className="px-4 py-3 border-b border-stone-100 dark:border-slate-800/80 bg-white dark:bg-[#0D121C] flex items-center justify-between">
                      <p className="text-xs font-semibold text-stone-900 dark:text-[#F8FAFC]">
                        {isAdmin ? 'Hạng mục cần điều hành' : 'Nhắc nhở hộ gia đình'}
                      </p>
                      <span className="text-[11px] font-mono font-semibold text-[#B91C1C] dark:text-amber-400 tabular-nums">
                        {totalActionableCount} mục
                      </span>
                    </div>
                  <div className="divide-y divide-stone-100 dark:divide-slate-800/80 max-h-72 overflow-y-auto">
                    {notifications.length === 0 || totalActionableCount === 0 ? (
                      <div className="px-4 py-6 text-center text-xs text-stone-500 dark:text-[#94A3B8]">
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
                            className="w-full px-4 py-3 text-left hover:bg-[#F8F7F4] dark:hover:bg-slate-800/50 transition-colors flex items-start justify-between gap-3 cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p
                                className={`text-xs font-semibold ${
                                  item.tone === 'danger'
                                    ? 'text-[#B91C1C] dark:text-red-400'
                                    : 'text-stone-900 dark:text-[#F8FAFC]'
                                }`}
                              >
                                {item.title}
                              </p>
                              <p className="text-[11px] text-stone-500 dark:text-[#94A3B8] mt-0.5">
                                {item.description}
                              </p>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold tabular-nums shrink-0 ${
                                item.tone === 'danger'
                                  ? 'bg-red-50 text-[#B91C1C] dark:bg-red-500/15 dark:text-red-400 dark:border dark:border-red-500/30'
                                  : 'bg-amber-50 text-[#B45309] dark:bg-amber-500/15 dark:text-amber-400 dark:border dark:border-amber-500/30'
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
              className="hidden md:inline-flex items-center justify-center min-w-[38px] min-h-[38px] rounded-xl border border-[#E7E5E4] dark:border-slate-800/90 bg-white dark:bg-[#131926] text-stone-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
              aria-label={theme === 'light' ? 'Chuyển sang chế độ tối' : 'Chuyển sang chế độ sáng'}
              title={theme === 'light' ? 'Giao diện tối' : 'Giao diện sáng'}
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-amber-400" />}
            </button>

            {/* User Avatar Menu */}
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 pl-1.5 pr-2 py-1 min-h-[44px] md:min-h-[38px] rounded-xl border border-[#E7E5E4] dark:border-slate-800/90 bg-white dark:bg-[#131926] hover:bg-[#F8F7F4] dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.fullName}
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 rounded-lg object-cover shrink-0 border border-amber-300/70 dark:border-amber-500/40"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#D97706] to-[#F59E0B] text-white text-xs font-semibold flex items-center justify-center shrink-0 shadow-xs">
                    {initials}
                  </div>
                )}
                <div className="hidden sm:block text-left min-w-0 max-w-[175px]">
                  <p className="text-xs font-semibold text-stone-900 dark:text-[#F8FAFC] truncate">
                    {user.fullName}
                  </p>
                  <p className="text-[11px] text-stone-500 dark:text-[#94A3B8] truncate">
                    {roleLabel}
                  </p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-stone-400 dark:text-[#94A3B8] shrink-0" />
              </button>

              {userMenuOpen && (
                <div className="animate-modal-in absolute right-0 mt-2 w-64 rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 shadow-xl dark:shadow-black/60 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] ring-1 ring-stone-900/5 dark:ring-white/5 py-1.5 z-40">
                  <div className="px-4 py-2.5 border-b border-stone-100 dark:border-slate-800/80 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-stone-900 dark:text-[#F8FAFC] truncate">
                        {user.fullName}
                      </p>
                      <p className="text-xs text-stone-500 dark:text-[#94A3B8] truncate">
                        {user.email}
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-[#B45309] border border-amber-300/80 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30 shrink-0">
                      {isAdmin ? 'ADMIN' : 'CƯ DÂN'}
                    </span>
                  </div>
                  {!isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onSelectTab('personal');
                      }}
                      className="w-full min-h-[42px] flex items-center gap-2.5 px-4 py-2 text-sm text-stone-700 dark:text-slate-200 hover:bg-[#F8F7F4] dark:hover:bg-slate-800/60 transition-colors text-left cursor-pointer"
                    >
                      <UserIcon className="w-4 h-4 text-[#D97706] dark:text-amber-400" />
                      Hồ sơ cá nhân
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      setPasswordModalOpen(true);
                    }}
                    className="w-full min-h-[42px] flex items-center gap-2.5 px-4 py-2 text-sm text-stone-700 dark:text-slate-200 hover:bg-[#F8F7F4] dark:hover:bg-slate-800/60 transition-colors text-left cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4 text-stone-400 dark:text-[#94A3B8]" />
                    Đổi mật khẩu
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      onLogout();
                    }}
                    className="w-full min-h-[42px] flex items-center gap-2.5 px-4 py-2 text-sm text-[#B91C1C] dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/15 transition-colors text-left cursor-pointer border-t border-stone-100 dark:border-slate-800/80"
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

      {/* Mobile Sticky Crimson Bottom Navigation Bar (< 768px) */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-gradient-to-r from-[#7F1D1D] to-[#991B1B] dark:from-[#1A0D10]/95 dark:to-[#111622]/95 backdrop-blur-xl border-t border-[#F59E0B]/30 dark:border-white/10 pb-safe shadow-[0_-4px_20px_-6px_rgba(127,29,29,0.35)] dark:shadow-[0_-8px_28px_-6px_rgba(0,0,0,0.55)]"
        aria-label="Điều hướng nhanh di động"
      >
        <div className="flex items-stretch justify-around px-1.5 py-1.5 gap-1">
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
                className={`relative flex flex-col items-center justify-center min-h-[52px] px-1.5 rounded-xl min-w-0 flex-1 transition-all active:scale-95 ${
                  isDanger
                    ? isActive
                      ? 'bg-white text-[#B91C1C] dark:bg-red-500/20 dark:text-red-300 dark:border dark:border-red-500/40 shadow-sm'
                      : 'text-amber-200 dark:text-amber-300 hover:bg-white/10'
                    : isActive
                    ? 'bg-white text-[#991B1B] dark:bg-white/10 dark:text-[#F8FAFC] dark:border dark:border-white/15 shadow-sm'
                    : 'text-red-100/90 dark:text-slate-300 hover:bg-white/10'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="mt-1 text-[10.5px] font-semibold truncate max-w-full leading-none">
                  {displayLabel}
                </span>
                {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                  <span
                    className={`absolute top-1 right-2 min-w-[16px] h-[16px] px-1 rounded-full text-[9px] font-mono font-bold tabular-nums flex items-center justify-center ring-2 ring-[#7F1D1D] dark:ring-[#111622] ${
                      isActive
                        ? 'bg-[#B91C1C] dark:bg-[#DC2626] text-white'
                        : 'bg-[#F59E0B] text-[#7F1D1D] dark:text-[#0B0F17]'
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
            className={`relative flex flex-col items-center justify-center min-h-[52px] px-1.5 rounded-xl min-w-0 flex-1 transition-all active:scale-95 ${
              mobileMoreOpen || isSecondaryTabActive
                ? 'bg-white text-[#991B1B] dark:bg-white/10 dark:text-[#F8FAFC] dark:border dark:border-white/15 shadow-sm'
                : 'text-red-100/90 dark:text-slate-300 hover:bg-white/10'
            }`}
          >
            <LayoutGrid className="w-5 h-5 shrink-0" />
            <span className="mt-1 text-[10.5px] font-semibold truncate max-w-full leading-none">
              {isAdmin ? 'Tất cả mục' : 'Menu / Thêm'}
            </span>
            {secondaryBadgeCount > 0 && (
              <span
                className={`absolute top-1 right-2 min-w-[16px] h-[16px] px-1 rounded-full text-[9px] font-mono font-bold tabular-nums flex items-center justify-center ring-2 ring-[#7F1D1D] dark:ring-[#111622] ${
                  mobileMoreOpen || isSecondaryTabActive
                    ? 'bg-[#B91C1C] dark:bg-[#DC2626] text-white'
                    : 'bg-[#F59E0B] text-[#7F1D1D] dark:text-[#0B0F17]'
                }`}
              >
                {secondaryBadgeCount > 99 ? '99+' : secondaryBadgeCount}
              </span>
            )}
          </button>
        </div>
      </nav>

      {/* Mobile Bottom Sheet Menu ("Menu / Thêm" & "Tất cả mục") */}
      {mobileMoreOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 flex items-end bg-[#1C1917]/65 dark:bg-[#05080F]/75 backdrop-blur-[3px]"
          onClick={() => setMobileMoreOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={isAdmin ? 'Tất cả chức năng quản trị' : 'Menu chức năng cư dân'}
        >
          <div
            className="animate-sheet-up w-full max-h-[88dvh] rounded-t-2xl bg-white dark:bg-[#131926] border-t border-[#E7E5E4] dark:border-slate-800/90 shadow-2xl dark:shadow-black/60 flex flex-col overflow-hidden pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-center pt-2.5 pb-1 shrink-0">
              <span className="w-10 h-1 rounded-full bg-stone-300 dark:bg-slate-700" aria-hidden="true" />
            </div>

            <div className="px-4 py-3 border-b border-stone-100 dark:border-slate-800/80 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.fullName}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-xl object-cover shrink-0 border border-amber-300/70 dark:border-amber-500/40"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#D97706] to-[#F59E0B] text-white text-sm font-bold flex items-center justify-center shrink-0">
                    {initials}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-stone-900 dark:text-[#F8FAFC] truncate">
                      {user.fullName}
                    </p>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-amber-100 text-[#B45309] border border-amber-300/80 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30 shrink-0">
                      {isAdmin ? 'ADMIN' : 'CƯ DÂN'}
                    </span>
                  </div>
                  <p className="text-xs text-stone-500 dark:text-[#94A3B8] truncate">
                    {roleLabel}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMoreOpen(false)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-stone-400 dark:text-[#94A3B8] hover:bg-stone-100 dark:hover:bg-slate-800/70"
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
                className="w-full min-h-[44px] flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#0D121C] border border-[#E7E5E4] dark:border-slate-800/90 text-xs font-medium text-stone-600 dark:text-[#94A3B8]"
              >
                <span className="flex items-center gap-2.5">
                  <Search className="w-4 h-4 text-[#B91C1C] dark:text-amber-400" />
                  Tìm kiếm nhanh hồ sơ, khoản thu, sổ tay...
                </span>
                <ChevronRight className="w-4 h-4 text-stone-400 dark:text-[#64748B]" />
              </button>

              {/* All Modules Grid */}
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400 dark:text-[#64748B] mb-2">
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
                              ? 'bg-red-50 dark:bg-red-500/20 border-[#B91C1C] dark:border-red-500/40 text-[#B91C1C] dark:text-red-300'
                              : 'bg-red-50/50 dark:bg-red-500/10 border-red-200/80 dark:border-red-500/25 text-[#B91C1C] dark:text-red-400'
                            : isActive
                            ? 'bg-[#FEF9C3]/60 dark:bg-amber-500/15 border-[#D97706]/60 dark:border-amber-500/40 text-[#991B1B] dark:text-amber-300'
                            : 'bg-[#F8F7F4] dark:bg-[#0D121C] border-[#E7E5E4] dark:border-slate-800/80 text-stone-700 dark:text-[#F8FAFC]'
                        }`}
                      >
                        <Icon className="w-4.5 h-4.5 shrink-0" />
                        <span className="text-xs font-semibold leading-snug line-clamp-2 flex-1">
                          {item.label}
                        </span>
                        {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                          <span
                            className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold text-white tabular-nums shrink-0 ${
                              isDanger ? 'bg-[#DC2626]' : 'bg-[#B91C1C] dark:bg-[#DC2626]'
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

              {/* App Settings & Account Controls */}
              <div className="space-y-2 pt-2 border-t border-stone-100 dark:border-slate-800/80">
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
                          ? 'bg-[#FEF9C3]/70 dark:bg-amber-500/15 border-[#D97706]/60 dark:border-amber-500/40 text-[#991B1B] dark:text-amber-300'
                          : 'border-[#E7E5E4] dark:border-slate-800/80 bg-[#F8F7F4] dark:bg-[#0D121C] text-stone-700 dark:text-slate-200'
                      }`}
                    >
                      <UserIcon className="w-4 h-4 text-[#D97706] dark:text-amber-400" />
                      <span>Hồ sơ cá nhân</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMobileMoreOpen(false);
                        setPasswordModalOpen(true);
                      }}
                      className="min-h-[46px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-[#E7E5E4] dark:border-slate-800/80 bg-[#F8F7F4] dark:bg-[#0D121C] text-xs font-semibold text-stone-700 dark:text-slate-200"
                    >
                      <KeyRound className="w-4 h-4 text-stone-500 dark:text-[#94A3B8]" />
                      <span>Đổi mật khẩu</span>
                    </button>
                  </div>
                )}

                <div className={isAdmin ? 'grid grid-cols-2 gap-2' : 'grid grid-cols-1 gap-2'}>
                  <button
                    type="button"
                    onClick={onToggleTheme}
                    className="min-h-[46px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-[#E7E5E4] dark:border-slate-800/80 bg-[#F8F7F4] dark:bg-[#0D121C] text-xs font-semibold text-stone-700 dark:text-slate-200"
                  >
                    {theme === 'light' ? (
                      <>
                        <Moon className="w-4 h-4 text-[#B91C1C]" />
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
                      className="min-h-[46px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-[#E7E5E4] dark:border-slate-800/80 bg-[#F8F7F4] dark:bg-[#0D121C] text-xs font-semibold text-stone-700 dark:text-slate-200"
                    >
                      <KeyRound className="w-4 h-4 text-stone-500 dark:text-[#94A3B8]" />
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
                  className="w-full min-h-[46px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50/80 dark:bg-red-500/15 text-sm font-semibold text-[#B91C1C] dark:text-red-400"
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
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-red-500/15 border border-rose-200 dark:border-red-500/30 text-sm text-rose-700 dark:text-red-400">
              {pwError}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
              Mật khẩu hiện tại
            </label>
            <input
              type="password"
              required
              value={currentPw}
              onChange={(e) => setCurrentPw(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
              Mật khẩu mới
            </label>
            <input
              type="password"
              required
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              placeholder="Tối thiểu 6 ký tự"
              className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
              Xác nhận mật khẩu mới
            </label>
            <input
              type="password"
              required
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setPasswordModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-medium text-stone-700 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800/70 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={pwSaving}
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#EF4444] dark:shadow-lg dark:shadow-red-950/50 text-white disabled:opacity-60 cursor-pointer"
            >
              {pwSaving ? 'Đang lưu...' : 'Lưu mật khẩu mới'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
