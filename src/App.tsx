/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BookOpen,
  FileBadge2,
  Home,
  Megaphone,
  MessageSquareText,
  Newspaper,
  Siren,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import {
  AdminServiceRequest,
  Announcement,
  EmergencyAlert,
  FeeCampaign,
  Feedback,
  HandbookArticle,
  HotlineContact,
  Household,
  Member,
  Transaction,
  User,
  VietQRSettings,
} from '@/src/types/models';
import { ADMIN_EMAIL, authService } from '@/src/services/authService';
import { residentService } from '@/src/services/residentService';
import { feeService } from '@/src/services/feeService';
import { feedbackService } from '@/src/services/feedbackService';
import { announcementService } from '@/src/services/announcementService';
import { adminServiceRequestService } from '@/src/services/adminServiceRequestService';
import { handbookService } from '@/src/services/handbookService';
import { emergencyService } from '@/src/services/emergencyService';
import { formatDateTimeVN, generateId } from '@/src/utils/formatters';
import { AuthScreen } from '@/src/components/auth/AuthScreen';
import {
  AppShell,
  HeaderNotificationItem,
  NavItem,
} from '@/src/components/layout/AppShell';
import { AppShellSkeleton } from '@/src/components/ui/Skeletons';
import { ToastContainer, ToastMessage } from '@/src/components/ui/Toast';
import { PersonalProfileView } from '@/src/components/resident/PersonalProfileView';
import { HouseholdProfileView } from '@/src/components/resident/HouseholdProfileView';
import { ResidentAdminServicesView } from '@/src/components/resident/ResidentAdminServicesView';
import { FeePaymentView } from '@/src/components/resident/FeePaymentView';
import { FeedbackView } from '@/src/components/resident/FeedbackView';
import { ResidentHandbookView } from '@/src/components/resident/ResidentHandbookView';
import { ResidentEmergencyView } from '@/src/components/resident/ResidentEmergencyView';
import { AnnouncementFeedView } from '@/src/components/resident/AnnouncementFeedView';
import { ResidentAssistantWidget } from '@/src/components/resident/ResidentAssistantWidget';
import { AdminOverviewView } from '@/src/components/admin/AdminOverviewView';
import { ResidentManagementView } from '@/src/components/admin/ResidentManagementView';
import { AccountApprovalView } from '@/src/components/admin/AccountApprovalView';
import { AdminServiceRequestsView } from '@/src/components/admin/AdminServiceRequestsView';
import { FeeManagementView } from '@/src/components/admin/FeeManagementView';
import { AdminFeedbackView } from '@/src/components/admin/AdminFeedbackView';
import { AdminHandbookView } from '@/src/components/admin/AdminHandbookView';
import { AdminEmergencyView } from '@/src/components/admin/AdminEmergencyView';
import {
  AnnouncementDraftPayload,
  AnnouncementManagerView,
} from '@/src/components/admin/AnnouncementManagerView';

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [firestoreError, setFirestoreError] = useState<string | null>(null);

  // Live Firestore collections
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [households, setHouseholds] = useState<Household[]>([]);
  const [residentHousehold, setResidentHousehold] = useState<Household | undefined>(
    undefined
  );
  const [members, setMembers] = useState<Member[]>([]);
  const [campaigns, setCampaigns] = useState<FeeCampaign[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [vietqrSettings, setVietqrSettings] = useState<VietQRSettings | null>(null);
  const [serviceRequests, setServiceRequests] = useState<AdminServiceRequest[]>([]);
  const [handbooks, setHandbooks] = useState<HandbookArticle[]>([]);
  const [emergencies, setEmergencies] = useState<EmergencyAlert[]>([]);
  const [hotlines, setHotlines] = useState<HotlineContact[]>([]);

  const [residentTab, setResidentTab] = useState<string>('profile');
  const [adminTab, setAdminTab] = useState<string>('overview');
  const [quickSelectedHouseholdId, setQuickSelectedHouseholdId] = useState<string | null>(
    null
  );
  const [pendingAnnouncementDraft, setPendingAnnouncementDraft] =
    useState<AnnouncementDraftPayload | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0B0F17' : '#F8F7F4');
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const addToast = useCallback((type: 'success' | 'error', message: string) => {
    const id = generateId('toast');
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleListenerError = useCallback((err: Error) => {
    setFirestoreError(
      `Không thể đồng bộ dữ liệu Firestore (${err.message}). Vui lòng kiểm tra Firestore Rules trong Firebase Console.`
    );
  }, []);

  // 1. Subscribe to Firebase Auth state
  useEffect(() => {
    const unsubscribe = authService.onAuthChange((fbUser) => {
      setFirebaseUser(fbUser);
      setAuthReady(true);
      setFirestoreError(null);
      if (!fbUser) {
        setCurrentUser(null);
        setProfileLoading(false);
        setAllUsers([]);
        setHouseholds([]);
        setResidentHousehold(undefined);
        setMembers([]);
        setCampaigns([]);
        setTransactions([]);
        setFeedbacks([]);
        setAnnouncements([]);
        setVietqrSettings(null);
        setServiceRequests([]);
        setHandbooks([]);
        setEmergencies([]);
        setHotlines([]);
        setResidentTab('profile');
        setAdminTab('overview');
        setQuickSelectedHouseholdId(null);
      } else {
        setProfileLoading(true);
      }
    });
    return () => unsubscribe();
  }, []);

  // 2. Subscribe to current user's Firestore profile doc (users/{uid})
  useEffect(() => {
    if (!firebaseUser) return;
    setProfileLoading(true);
    const unsubscribe = authService.subscribeCurrentUserProfile(
      firebaseUser.uid,
      (profile) => {
        if (profile) {
          if (
            profile.email.toLowerCase() === ADMIN_EMAIL &&
            (profile.role !== 'admin' || profile.status !== 'active')
          ) {
            setCurrentUser({ ...profile, role: 'admin', status: 'active' });
          } else {
            setCurrentUser(profile);
          }
        } else {
          setCurrentUser(null);
        }
        setProfileLoading(false);
      },
      (err) => {
        handleListenerError(err);
        setProfileLoading(false);
      }
    );
    return () => unsubscribe();
  }, [firebaseUser, handleListenerError]);

  // 3. Subscribe to role-specific & shared Firestore collections when active
  const isActiveAdmin =
    currentUser?.status === 'active' && currentUser.role === 'admin';
  const isActiveResident =
    currentUser?.status === 'active' && currentUser.role === 'resident';
  const currentUserId = currentUser?.id || '';
  const residentHouseholdCode = currentUser?.householdCode || '';

  useEffect(() => {
    if (!isActiveAdmin) return;

    const unsubUsers = authService.subscribeAllUsers(setAllUsers, handleListenerError);
    const unsubHouseholds = residentService.subscribeHouseholds(
      setHouseholds,
      handleListenerError
    );
    const unsubMembers = residentService.subscribeAllMembers(
      setMembers,
      handleListenerError
    );
    const unsubCampaigns = feeService.subscribeCampaigns(
      setCampaigns,
      handleListenerError
    );
    const unsubTransactions = feeService.subscribeTransactions(
      setTransactions,
      handleListenerError
    );
    const unsubFeedbacks = feedbackService.subscribeFeedbacks(
      setFeedbacks,
      handleListenerError
    );
    const unsubAnnouncements = announcementService.subscribeAnnouncements(
      setAnnouncements,
      handleListenerError
    );
    const unsubRequests = adminServiceRequestService.subscribeAllRequests(
      setServiceRequests,
      handleListenerError
    );
    const unsubHandbooks = handbookService.subscribeHandbooks(
      setHandbooks,
      handleListenerError
    );
    const unsubEmergencies = emergencyService.subscribeAllEmergencies(
      setEmergencies,
      handleListenerError
    );
    const unsubHotlines = emergencyService.subscribeHotlines(
      setHotlines,
      handleListenerError
    );

    return () => {
      unsubUsers();
      unsubHouseholds();
      unsubMembers();
      unsubCampaigns();
      unsubTransactions();
      unsubFeedbacks();
      unsubAnnouncements();
      unsubRequests();
      unsubHandbooks();
      unsubEmergencies();
      unsubHotlines();
    };
  }, [isActiveAdmin, handleListenerError]);

  useEffect(() => {
    if (!isActiveResident || !currentUserId) return;

    const unsubCampaigns = feeService.subscribeCampaigns(
      setCampaigns,
      handleListenerError
    );
    const unsubAnnouncements = announcementService.subscribeAnnouncements(
      setAnnouncements,
      handleListenerError
    );
    const unsubRequests = adminServiceRequestService.subscribeRequestsByUser(
      currentUserId,
      setServiceRequests,
      handleListenerError
    );
    const unsubHandbooks = handbookService.subscribeHandbooks(
      setHandbooks,
      handleListenerError
    );
    const unsubEmergencies = emergencyService.subscribeEmergenciesByUser(
      currentUserId,
      setEmergencies,
      handleListenerError
    );
    const unsubHotlines = emergencyService.subscribeHotlines(
      setHotlines,
      handleListenerError
    );

    return () => {
      unsubCampaigns();
      unsubAnnouncements();
      unsubRequests();
      unsubHandbooks();
      unsubEmergencies();
      unsubHotlines();
    };
  }, [isActiveResident, currentUserId, handleListenerError]);

  useEffect(() => {
    if (!isActiveResident || !residentHouseholdCode) return;

    const unsubHousehold = residentService.subscribeHouseholdByCode(
      residentHouseholdCode,
      setResidentHousehold,
      handleListenerError
    );

    return () => {
      unsubHousehold();
    };
  }, [isActiveResident, residentHouseholdCode, handleListenerError]);

  useEffect(() => {
    if (!isActiveAdmin && !isActiveResident) return;
    const unsubVietQR = feeService.subscribeVietQRSettings(
      setVietqrSettings,
      handleListenerError
    );
    return () => {
      unsubVietQR();
    };
  }, [isActiveAdmin, isActiveResident, handleListenerError]);

  const residentHouseholdId = residentHousehold?.id || '';

  useEffect(() => {
    if (!isActiveResident || !residentHouseholdId) {
      if (isActiveResident) {
        setMembers([]);
        setTransactions([]);
        setFeedbacks([]);
      }
      return;
    }

    const unsubMembers = residentService.subscribeMembersByHousehold(
      residentHouseholdId,
      setMembers,
      handleListenerError
    );
    const unsubTransactions = feeService.subscribeTransactionsByHousehold(
      residentHouseholdId,
      setTransactions,
      handleListenerError
    );
    const unsubFeedbacks = feedbackService.subscribeFeedbacksByHousehold(
      residentHouseholdId,
      setFeedbacks,
      handleListenerError
    );

    return () => {
      unsubMembers();
      unsubTransactions();
      unsubFeedbacks();
    };
  }, [isActiveResident, residentHouseholdId, handleListenerError]);

  const handleLogout = async () => {
    await authService.logout();
    setResidentTab('profile');
    setAdminTab('overview');
    setQuickSelectedHouseholdId(null);
  };

  // Admin derived users
  const pendingUsers = useMemo(
    () => allUsers.filter((u) => u.status === 'pending'),
    [allUsers]
  );
  const processedUsers = useMemo(
    () => allUsers.filter((u) => u.role === 'resident' && u.status !== 'pending'),
    [allUsers]
  );

  // Linked member record for Resident Personal Profile
  const linkedMember = useMemo(() => {
    if (!currentUser || isActiveAdmin) return undefined;
    const cleanCccd = (currentUser.cccd || '').trim();
    const cleanEmail = (currentUser.email || '').trim().toLowerCase();
    const pool =
      members.length > 0
        ? members
        : residentHousehold?.members ?? [];
    return pool.find(
      (m) =>
        (cleanCccd && (m.cccd || '').trim() === cleanCccd) ||
        m.uid === currentUser.id ||
        m.id === currentUser.id ||
        (cleanEmail && (m.email || '').trim().toLowerCase() === cleanEmail)
    );
  }, [currentUser, isActiveAdmin, members, residentHousehold]);

  // Resident derived counts
  const residentUnpaidCount = useMemo(() => {
    if (!residentHousehold) return 0;
    return campaigns.filter((c) => {
      const tx = transactions.find(
        (t) => t.campaignId === c.id && t.householdId === residentHousehold.id
      );
      return !tx || tx.status === 'unpaid' || tx.status === 'rejected';
    }).length;
  }, [campaigns, residentHousehold, transactions]);

  const residentActiveServiceCount = useMemo(
    () =>
      serviceRequests.filter(
        (r) => r.status === 'pending' || r.status === 'processing'
      ).length,
    [serviceRequests]
  );

  const residentNavItems: NavItem[] = useMemo(
    () => [
      {
        id: 'profile',
        label: 'Hồ sơ hộ gia đình',
        shortLabel: 'Hộ gia đình',
        icon: Home,
      },
      {
        id: 'services',
        label: 'Dịch vụ hành chính',
        shortLabel: 'Hành chính',
        icon: FileBadge2,
        badgeCount: residentActiveServiceCount,
      },
      {
        id: 'fees',
        label: 'Thu phí & VietQR',
        shortLabel: 'Thu phí',
        icon: Wallet,
        badgeCount: residentUnpaidCount,
      },
      {
        id: 'feedback',
        label: 'Phản ánh & Kiến nghị',
        shortLabel: 'Phản ánh',
        icon: MessageSquareText,
      },
      {
        id: 'handbook',
        label: 'Sổ tay cư dân',
        shortLabel: 'Sổ tay',
        icon: BookOpen,
      },
      {
        id: 'emergency',
        label: 'Khẩn cấp & Hotline',
        shortLabel: 'Khẩn cấp',
        icon: Siren,
        highlight: 'danger',
      },
      {
        id: 'announcements',
        label: 'Bảng tin Thông báo',
        shortLabel: 'Thông báo',
        icon: Newspaper,
      },
    ],
    [residentActiveServiceCount, residentUnpaidCount]
  );

  // Admin derived counts
  const pendingTxCount = useMemo(
    () => transactions.filter((t) => t.status === 'pending').length,
    [transactions]
  );
  const pendingFeedbackCount = useMemo(
    () => feedbacks.filter((f) => f.status === 'pending').length,
    [feedbacks]
  );
  const pendingServiceCount = useMemo(
    () => serviceRequests.filter((r) => r.status === 'pending').length,
    [serviceRequests]
  );
  const activeEmergencyAlerts = useMemo(
    () => emergencies.filter((e) => e.status === 'active'),
    [emergencies]
  );

  const adminNavItems: NavItem[] = useMemo(
    () => [
      {
        id: 'overview',
        label: 'Tổng quan & Thống kê',
        shortLabel: 'Tổng quan',
        icon: BarChart3,
      },
      {
        id: 'residents',
        label: 'Cư dân & Hộ gia đình',
        shortLabel: 'Cư dân',
        icon: Users,
      },
      {
        id: 'approvals',
        label: 'Duyệt tài khoản',
        shortLabel: 'Duyệt TK',
        icon: UserCheck,
        badgeCount: pendingUsers.length,
      },
      {
        id: 'services',
        label: 'Dịch vụ hành chính',
        shortLabel: 'Hành chính',
        icon: FileBadge2,
        badgeCount: pendingServiceCount,
      },
      {
        id: 'fees',
        label: 'Quản lý Thu phí',
        shortLabel: 'Thu phí',
        icon: Wallet,
        badgeCount: pendingTxCount,
      },
      {
        id: 'feedbacks',
        label: 'Quản lý Phản ánh',
        shortLabel: 'Phản ánh',
        icon: MessageSquareText,
        badgeCount: pendingFeedbackCount,
      },
      {
        id: 'handbook',
        label: 'Quản lý Sổ tay',
        shortLabel: 'Sổ tay',
        icon: BookOpen,
      },
      {
        id: 'emergency',
        label: 'Điều hành Khẩn cấp',
        shortLabel: 'Khẩn cấp',
        icon: Siren,
        badgeCount: activeEmergencyAlerts.length,
        highlight: 'danger',
      },
      {
        id: 'announcements',
        label: 'Quản lý Thông báo',
        shortLabel: 'Thông báo',
        icon: Megaphone,
      },
    ],
    [
      activeEmergencyAlerts.length,
      pendingFeedbackCount,
      pendingServiceCount,
      pendingTxCount,
      pendingUsers.length,
    ]
  );

  const urgentAnnouncementCount = useMemo(
    () => announcements.filter((a) => a.category === 'Khẩn cấp').length,
    [announcements]
  );

  const headerNotifications = useMemo<HeaderNotificationItem[]>(() => {
    if (currentUser?.role === 'admin') {
      return [
        {
          id: 'notif_sos',
          title: 'Tín hiệu SOS khẩn cấp chưa tiếp nhận',
          description: 'Cần điều phối lực lượng hỗ trợ cư dân ngay lập tức',
          count: activeEmergencyAlerts.length,
          targetTab: 'emergency',
          tone: 'danger',
        },
        {
          id: 'notif_services',
          title: 'Hồ sơ dịch vụ hành chính chờ xử lý',
          description: 'Kiểm tra yêu cầu xác nhận cư trú, giấy giới thiệu',
          count: pendingServiceCount,
          targetTab: 'services',
        },
        {
          id: 'notif_approvals',
          title: 'Tài khoản cư dân chờ duyệt',
          description: 'Kiểm tra mã hộ khẩu và phê duyệt tài khoản mới',
          count: pendingUsers.length,
          targetTab: 'approvals',
        },
        {
          id: 'notif_fees',
          title: 'Biên lai VietQR chờ đối soát',
          description: 'Xác nhận các khoản thu cư dân đã chuyển khoản',
          count: pendingTxCount,
          targetTab: 'fees',
        },
        {
          id: 'notif_feedbacks',
          title: 'Phản ánh kiến nghị mới',
          description: 'Phân loại và cập nhật tiến độ xử lý cho cư dân',
          count: pendingFeedbackCount,
          targetTab: 'feedbacks',
        },
      ];
    }

    return [
      {
        id: 'notif_res_fees',
        title: 'Khoản thu hộ gia đình cần đóng',
        description: 'Xem mã VietQR và gửi ảnh minh chứng chuyển khoản',
        count: residentUnpaidCount,
        targetTab: 'fees',
      },
      {
        id: 'notif_res_services',
        title: 'Hồ sơ hành chính đang xử lý',
        description: 'Theo dõi tiến độ giải quyết hồ sơ trực tuyến',
        count: residentActiveServiceCount,
        targetTab: 'services',
      },
      {
        id: 'notif_res_urgent',
        title: 'Thông báo khẩn cấp Tổ dân phố 5',
        description: 'Xem các thông báo quan trọng được ghim đầu bảng tin',
        count: urgentAnnouncementCount,
        targetTab: 'announcements',
        tone: 'danger',
      },
    ];
  }, [
    activeEmergencyAlerts.length,
    currentUser?.role,
    pendingFeedbackCount,
    pendingServiceCount,
    pendingTxCount,
    pendingUsers.length,
    residentActiveServiceCount,
    residentUnpaidCount,
    urgentAnnouncementCount,
  ]);

  if (!authReady || (firebaseUser && profileLoading)) {
    return <AppShellSkeleton />;
  }

  if (!firebaseUser || !currentUser || currentUser.status !== 'active') {
    const pendingAccount =
      currentUser && currentUser.status === 'pending' ? currentUser : null;
    const rejectedAccount =
      currentUser && currentUser.status === 'rejected' ? currentUser : null;

    return (
      <>
        <AuthScreen
          pendingAccount={pendingAccount}
          rejectedAccount={rejectedAccount}
          onClearAuthSession={handleLogout}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const isAdmin = currentUser.role === 'admin';
  const newestSos = activeEmergencyAlerts[0];

  return (
    <>
      <AppShell
        user={currentUser}
        navItems={isAdmin ? adminNavItems : residentNavItems}
        activeTab={isAdmin ? adminTab : residentTab}
        onSelectTab={(tab) => (isAdmin ? setAdminTab(tab) : setResidentTab(tab))}
        theme={theme}
        onToggleTheme={toggleTheme}
        onLogout={handleLogout}
        onToast={addToast}
        hasSyncError={Boolean(firestoreError)}
        notifications={headerNotifications}
        households={isAdmin ? households : residentHousehold ? [residentHousehold] : []}
        members={members}
        campaigns={campaigns}
        announcements={announcements}
        handbooks={handbooks}
        onQuickSelectHousehold={(householdId) => {
          setAdminTab('residents');
          setQuickSelectedHouseholdId(householdId);
        }}
      >
        {firestoreError && (
          <div className="mb-6 flex items-start gap-3 p-4 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-sm text-amber-800 dark:text-amber-300">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <div className="flex-1">
              <p className="font-semibold">Cảnh báo kết nối Firestore</p>
              <p className="mt-0.5 text-xs leading-relaxed">{firestoreError}</p>
            </div>
          </div>
        )}

        {/* Global Real-Time Admin SOS Alert Banner */}
        {isAdmin && activeEmergencyAlerts.length > 0 && newestSos && (
          <div className="mb-6 rounded-[14px] bg-gradient-to-r from-[#B91C1C] to-[#991B1B] dark:from-[#991B1B]/90 dark:via-[#7F1D1D]/90 dark:to-[#1A0D10] text-white p-4 sm:px-5 shadow-lg shadow-red-900/20 dark:shadow-xl dark:shadow-black/40 border border-[#F59E0B]/40 dark:border-red-500/30 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center shrink-0 animate-pulse">
                <Siren className="w-5 h-5 text-amber-200" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded-md bg-[#FEF9C3] text-[#991B1B] text-[11px] font-bold uppercase tracking-wider">
                    SOS Khẩn cấp ({activeEmergencyAlerts.length})
                  </span>
                  <span className="text-xs text-red-100 font-medium tabular-nums">
                    {formatDateTimeVN(newestSos.createdAt)}
                  </span>
                </div>
                <p className="mt-1 text-sm sm:text-base font-semibold truncate">
                  {newestSos.category} · {newestSos.residentName} (Hộ {newestSos.householdCode})
                </p>
                <p className="text-xs text-red-100 truncate">
                  Địa chỉ: {newestSos.address} · SĐT: {newestSos.phone}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setAdminTab('emergency')}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#991B1B] hover:bg-[#FEF9C3] dark:bg-amber-400 dark:text-[#111622] dark:hover:bg-amber-300 font-semibold text-xs sm:text-sm shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start md:self-center"
            >
              Xử lý ngay
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {isAdmin ? (
          <>
            {adminTab === 'overview' && (
              <AdminOverviewView
                households={households}
                members={members}
                campaigns={campaigns}
                transactions={transactions}
                feedbacks={feedbacks}
                serviceRequests={serviceRequests}
                emergencies={emergencies}
                pendingUsersCount={pendingUsers.length}
                onNavigate={setAdminTab}
                onPublishReportAsAnnouncement={(draft) => {
                  setPendingAnnouncementDraft(draft);
                  setAdminTab('announcements');
                }}
                onToast={addToast}
              />
            )}
            {adminTab === 'residents' && (
              <ResidentManagementView
                households={households}
                members={members}
                feedbacks={feedbacks}
                campaigns={campaigns}
                transactions={transactions}
                quickSelectedHouseholdId={quickSelectedHouseholdId}
                onClearQuickSelectedHousehold={() => setQuickSelectedHouseholdId(null)}
                onToast={addToast}
              />
            )}
            {adminTab === 'approvals' && (
              <AccountApprovalView
                pendingUsers={pendingUsers}
                processedUsers={processedUsers}
                households={households}
                members={members}
                onToast={addToast}
              />
            )}
            {adminTab === 'services' && (
              <AdminServiceRequestsView
                requests={serviceRequests}
                onToast={addToast}
              />
            )}
            {adminTab === 'fees' && (
              <FeeManagementView
                campaigns={campaigns}
                transactions={transactions}
                households={households}
                vietqrSettings={vietqrSettings}
                onToast={addToast}
              />
            )}
            {adminTab === 'feedbacks' && (
              <AdminFeedbackView feedbacks={feedbacks} onToast={addToast} />
            )}
            {adminTab === 'handbook' && (
              <AdminHandbookView
                user={currentUser}
                articles={handbooks}
                onToast={addToast}
              />
            )}
            {adminTab === 'emergency' && (
              <AdminEmergencyView
                alerts={emergencies}
                hotlines={hotlines}
                onToast={addToast}
              />
            )}
            {adminTab === 'announcements' && (
              <AnnouncementManagerView
                user={currentUser}
                announcements={announcements}
                initialDraft={pendingAnnouncementDraft}
                onConsumeInitialDraft={() => setPendingAnnouncementDraft(null)}
                onToast={addToast}
              />
            )}
          </>
        ) : (
          <>
            {residentTab === 'personal' && (
              <PersonalProfileView
                user={currentUser}
                linkedMember={linkedMember}
                onToast={addToast}
              />
            )}
            {residentTab === 'profile' && (
              <HouseholdProfileView
                user={currentUser}
                household={residentHousehold}
                members={members}
                onToast={addToast}
              />
            )}
            {residentTab === 'services' && (
              <ResidentAdminServicesView
                user={currentUser}
                household={residentHousehold}
                requests={serviceRequests}
                onToast={addToast}
              />
            )}
            {residentTab === 'fees' && (
              <FeePaymentView
                household={residentHousehold}
                members={members}
                campaigns={campaigns}
                transactions={transactions}
                vietqrSettings={vietqrSettings}
                onToast={addToast}
              />
            )}
            {residentTab === 'feedback' && (
              <FeedbackView
                user={currentUser}
                household={residentHousehold}
                feedbacks={feedbacks}
                onToast={addToast}
              />
            )}
            {residentTab === 'handbook' && (
              <ResidentHandbookView articles={handbooks} />
            )}
            {residentTab === 'emergency' && (
              <ResidentEmergencyView
                user={currentUser}
                household={residentHousehold}
                alerts={emergencies}
                hotlines={hotlines}
                onToast={addToast}
              />
            )}
            {residentTab === 'announcements' && (
              <AnnouncementFeedView announcements={announcements} />
            )}
          </>
        )}
      </AppShell>
      {!isAdmin && (
        <ResidentAssistantWidget
          user={currentUser}
          household={residentHousehold}
          unpaidCount={residentUnpaidCount}
          vietqrSettings={vietqrSettings}
        />
      )}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
