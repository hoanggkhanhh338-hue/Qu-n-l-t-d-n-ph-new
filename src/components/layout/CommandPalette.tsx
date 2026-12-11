import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  BookOpen,
  Command,
  FileCheck2,
  Home,
  Megaphone,
  Search,
  Siren,
  User as UserIcon,
  Wallet,
  X,
} from 'lucide-react';
import {
  Announcement,
  FeeCampaign,
  HandbookArticle,
  Household,
  Member,
} from '@/src/types/models';
import { NavItem } from '@/src/components/layout/AppShell';

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  navItems: NavItem[];
  isAdmin: boolean;
  households?: Household[];
  members?: Member[];
  campaigns?: FeeCampaign[];
  announcements?: Announcement[];
  handbooks?: HandbookArticle[];
  onSelectTab: (tabId: string) => void;
  onSelectHousehold?: (householdId: string) => void;
}

interface PaletteResult {
  id: string;
  group: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  action: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  navItems,
  isAdmin,
  households = [],
  members = [],
  campaigns = [],
  announcements = [],
  handbooks = [],
  onSelectTab,
  onSelectHousehold,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      const timer = setTimeout(() => inputRef.current?.focus(), 40);
      return () => clearTimeout(timer);
    }
  }, [open]);

  const results = useMemo<PaletteResult[]>(() => {
    const q = query.trim().toLowerCase();
    const list: PaletteResult[] = [];

    // 1. Navigation shortcuts
    navItems.forEach((nav) => {
      if (!q || nav.label.toLowerCase().includes(q)) {
        list.push({
          id: `nav_${nav.id}`,
          group: 'Phân hệ chức năng',
          title: nav.label,
          subtitle: isAdmin ? 'Quản trị viên TDP 5' : 'Cổng cư dân TDP 5',
          icon: nav.icon,
          badge:
            typeof nav.badgeCount === 'number' && nav.badgeCount > 0
              ? `${nav.badgeCount}`
              : undefined,
          action: () => {
            onSelectTab(nav.id);
            onClose();
          },
        });
      }
    });

    // 2. Households & Members (Admin)
    if (isAdmin && onSelectHousehold) {
      households
        .filter(
          (h) =>
            !q ||
            h.code.toLowerCase().includes(q) ||
            h.headName.toLowerCase().includes(q) ||
            h.houseNumber.toLowerCase().includes(q) ||
            h.address.toLowerCase().includes(q)
        )
        .slice(0, q ? 6 : 3)
        .forEach((h) => {
          list.push({
            id: `hh_${h.id}`,
            group: 'Hộ gia đình',
            title: `${h.code} · ${h.headName}`,
            subtitle: `${h.houseNumber} · ${h.residencyType}`,
            icon: Home,
            action: () => {
              onSelectTab('residents');
              onSelectHousehold(h.id);
              onClose();
            },
          });
        });

      if (q) {
        const hhMap = new Map(households.map((h) => [h.id, h]));
        members
          .filter(
            (m) =>
              m.fullName.toLowerCase().includes(q) ||
              m.cccd.toLowerCase().includes(q) ||
              (m.phone || '').includes(q)
          )
          .slice(0, 6)
          .forEach((m) => {
            const hh = hhMap.get(m.householdId);
            list.push({
              id: `mem_${m.id}`,
              group: 'Nhân khẩu',
              title: m.fullName,
              subtitle: `CCCD: ${m.cccd} · Hộ ${hh?.code || '—'} (${m.relationship})`,
              icon: UserIcon,
              action: () => {
                onSelectTab('residents');
                if (hh) onSelectHousehold(hh.id);
                onClose();
              },
            });
          });
      }
    }

    // 3. Handbooks
    if (q) {
      handbooks
        .filter(
          (hb) =>
            hb.title.toLowerCase().includes(q) ||
            hb.summary.toLowerCase().includes(q) ||
            hb.category.toLowerCase().includes(q)
        )
        .slice(0, 4)
        .forEach((hb) => {
          list.push({
            id: `hb_${hb.id}`,
            group: 'Sổ tay cư dân',
            title: hb.title,
            subtitle: hb.category,
            icon: BookOpen,
            action: () => {
              onSelectTab('handbook');
              onClose();
            },
          });
        });
    }

    // 4. Fee campaigns
    campaigns
      .filter(
        (c) =>
          !q ||
          c.title.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q)
      )
      .slice(0, q ? 4 : 2)
      .forEach((c) => {
        list.push({
          id: `camp_${c.id}`,
          group: 'Đợt thu phí',
          title: c.title,
          subtitle: `Hạn nộp ${c.dueDate}`,
          icon: Wallet,
          action: () => {
            onSelectTab('fees');
            onClose();
          },
        });
      });

    // 5. Quick Actions
    if (
      !isAdmin &&
      (q.includes('cá nhân') ||
        q.includes('tài khoản') ||
        q.includes('vneid') ||
        q.includes('ảnh'))
    ) {
      list.push({
        id: 'quick_personal_profile',
        group: 'Tài khoản cá nhân',
        title: 'Hồ sơ cá nhân',
        subtitle: 'Cập nhật SĐT, nghề nghiệp, định danh VNeID & ảnh đại diện',
        icon: UserIcon,
        action: () => {
          onSelectTab('personal');
          onClose();
        },
      });
    }

    if (q.includes('hành chính') || q.includes('giấy') || q.includes('tạm trú')) {
      list.push({
        id: 'quick_services',
        group: 'Tác vụ nhanh',
        title: isAdmin ? 'Quản lý Dịch vụ hành chính' : 'Nộp hồ sơ Dịch vụ hành chính',
        subtitle: 'Xác nhận cư trú, tạm trú/tạm vắng, giấy giới thiệu',
        icon: FileCheck2,
        action: () => {
          onSelectTab('services');
          onClose();
        },
      });
    }

    if (q.includes('sos') || q.includes('khẩn') || q.includes('hotline') || q.includes('cứu')) {
      list.push({
        id: 'quick_sos',
        group: 'Khẩn cấp',
        title: isAdmin ? 'Điều hành Khẩn cấp & Hotline' : 'Khẩn cấp & Đường dây nóng',
        subtitle: 'Cảnh báo SOS & danh bạ gọi nhanh',
        icon: Siren,
        action: () => {
          onSelectTab('emergency');
          onClose();
        },
      });
    }

    // 6. Announcements
    if (q) {
      announcements
        .filter(
          (a) =>
            a.title.toLowerCase().includes(q) ||
            a.content.toLowerCase().includes(q)
        )
        .slice(0, 4)
        .forEach((a) => {
          list.push({
            id: `ann_${a.id}`,
            group: 'Thông báo',
            title: a.title,
            subtitle: a.category,
            icon: Megaphone,
            action: () => {
              onSelectTab('announcements');
              onClose();
            },
          });
        });
    }

    return list;
  }, [
    query,
    navItems,
    isAdmin,
    households,
    members,
    handbooks,
    campaigns,
    announcements,
    onSelectTab,
    onSelectHousehold,
    onClose,
  ]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (results.length > 0 ? (prev + 1) % results.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          results.length > 0 ? (prev - 1 + results.length) % results.length : 0
        );
      } else if (e.key === 'Enter') {
        const chosen = results[activeIndex];
        if (chosen) {
          e.preventDefault();
          chosen.action();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, results, activeIndex, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto bg-[#1C1917]/65 dark:bg-[#05080F]/75 backdrop-blur-[3px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Tìm kiếm nhanh và điều hướng"
    >
      <div
        className="animate-modal-in w-full max-w-xl max-h-[90vh] flex flex-col my-auto rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 shadow-2xl dark:shadow-black/60 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] ring-1 ring-stone-900/5 dark:ring-white/10 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#E7E5E4] dark:border-slate-800/80 shrink-0">
          <Search className="w-4 h-4 text-[#B91C1C] dark:text-amber-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isAdmin
                ? 'Tìm nhanh phân hệ, mã hộ, tên chủ hộ, số CCCD, sổ tay...'
                : 'Nhảy nhanh tới phân hệ, sổ tay, dịch vụ hành chính, SOS...'
            }
            className="flex-1 bg-transparent text-sm text-stone-900 dark:text-[#F8FAFC] placeholder:text-stone-400 dark:placeholder:text-[#64748B] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-stone-400 dark:text-[#94A3B8] hover:text-stone-600 dark:hover:text-[#F8FAFC] cursor-pointer"
            aria-label="Đóng tìm kiếm nhanh"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 max-h-[360px] overflow-y-auto p-2 scrollbar-thin">
          {results.length === 0 ? (
            <div className="py-10 text-center text-sm text-stone-500 dark:text-[#94A3B8]">
              Không tìm thấy kết quả phù hợp với “{query}”.
            </div>
          ) : (
            <div className="space-y-1">
              {results.map((item, idx) => {
                const Icon = item.icon;
                const isSelected = idx === activeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={item.action}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#FEF9C3]/75 text-[#7F1D1D] dark:bg-amber-500/15 dark:text-[#F8FAFC]'
                        : 'text-stone-700 dark:text-slate-300 hover:bg-[#F8F7F4] dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-[#B91C1C] dark:bg-[#DC2626] text-white'
                            : 'bg-stone-100 dark:bg-[#0D121C] text-stone-500 dark:text-[#94A3B8]'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium truncate">{item.title}</p>
                          <span className="text-[11px] text-stone-400 dark:text-[#64748B] whitespace-nowrap">
                            {item.group}
                          </span>
                        </div>
                        <p className="text-xs text-stone-500 dark:text-[#94A3B8] truncate">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {item.badge && (
                        <span className="px-1.5 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-amber-100 text-[#B45309] dark:bg-amber-500/15 dark:text-amber-400 tabular-nums">
                          {item.badge}
                        </span>
                      )}
                      <ArrowRight
                        className={`w-3.5 h-3.5 transition-opacity ${
                          isSelected
                            ? 'opacity-100 text-[#B91C1C] dark:text-amber-400'
                            : 'opacity-0'
                        }`}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-[#E7E5E4] dark:border-slate-800/80 bg-[#F8F7F4] dark:bg-[#0D121C] flex items-center justify-between text-[11px] text-stone-500 dark:text-[#94A3B8] shrink-0">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-700/80 font-mono text-[10px]">
                ↑↓
              </kbd>
              Di chuyển
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-700/80 font-mono text-[10px]">
                Enter
              </kbd>
              Mở nhanh
            </span>
          </div>
          <span className="inline-flex items-center gap-1">
            <Command className="w-3 h-3 text-[#D97706]" />
            <span>Tổ dân phố 5 - P. Thiên Hương</span>
          </span>
        </div>
      </div>
    </div>,
    document.body
  );
};
