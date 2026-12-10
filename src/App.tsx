/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  AlertTriangle,
  Home,
  Loader2,
  Megaphone,
  MessageSquareText,
  Newspaper,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Announcement,
  FeeCampaign,
  Feedback,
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
import { generateId } from '@/src/utils/formatters';
import { AuthScreen } from '@/src/components/auth/AuthScreen';
import { AppShell, NavItem } from '@/src/components/layout/AppShell';
import { ToastContainer, ToastMessage } from '@/src/components/ui/Toast';
import { HouseholdProfileView } from '@/src/components/resident/HouseholdProfileView';
import { FeePaymentView } from '@/src/components/resident/FeePaymentView';
import { FeedbackView } from '@/src/components/resident/FeedbackView';
import { AnnouncementFeedView } from '@/src/components/resident/AnnouncementFeedView';
import { ResidentAssistantWidget } from '@/src/components/resident/ResidentAssistantWidget';
import { ResidentManagementView } from '@/src/components/admin/ResidentManagementView';
import { AccountApprovalView } from '@/src/components/admin/AccountApprovalView';
import { FeeManagementView } from '@/src/components/admin/FeeManagementView';
import { AdminFeedbackView } from '@/src/components/admin/AdminFeedbackView';
import { AnnouncementManagerView } from '@/src/components/admin/AnnouncementManagerView';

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

  const [residentTab, setResidentTab] = useState<string>('profile');
  const [adminTab, setAdminTab] = useState<string>('residents');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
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
          // Ensure admin@tdp5.vn always resolves as active admin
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

  // 3. Subscribe to shared & role-specific Firestore collections when active
  const isActiveAdmin =
    currentUser?.status === 'active' && currentUser.role === 'admin';
  const isActiveResident =
    currentUser?.status === 'active' && currentUser.role === 'resident';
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

    return () => {
      unsubUsers();
      unsubHouseholds();
      unsubMembers();
      unsubCampaigns();
      unsubTransactions();
      unsubFeedbacks();
      unsubAnnouncements();
    };
  }, [isActiveAdmin, handleListenerError]);

  useEffect(() => {
    if (!isActiveResident || !residentHouseholdCode) return;

    const unsubHousehold = residentService.subscribeHouseholdByCode(
      residentHouseholdCode,
      setResidentHousehold,
      handleListenerError
    );
    const unsubCampaigns = feeService.subscribeCampaigns(
      setCampaigns,
      handleListenerError
    );
    const unsubAnnouncements = announcementService.subscribeAnnouncements(
      setAnnouncements,
      handleListenerError
    );

    return () => {
      unsubHousehold();
      unsubCampaigns();
      unsubAnnouncements();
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
    setAdminTab('residents');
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

  const residentNavItems: NavItem[] = useMemo(
    () => [
      {
        id: 'profile',
        label: 'Hồ sơ hộ gia đình',
        shortLabel: 'Hồ sơ',
        icon: Home,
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
        id: 'announcements',
        label: 'Bảng tin Thông báo',
        shortLabel: 'Thông báo',
        icon: Newspaper,
      },
    ],
    [residentUnpaidCount]
  );

  const pendingTxCount = useMemo(
    () => transactions.filter((t) => t.status === 'pending').length,
    [transactions]
  );
  const pendingFeedbackCount = useMemo(
    () => feedbacks.filter((f) => f.status === 'pending').length,
    [feedbacks]
  );

  const adminNavItems: NavItem[] = useMemo(
    () => [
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
        id: 'announcements',
        label: 'Quản lý Thông báo',
        shortLabel: 'Thông báo',
        icon: Megaphone,
      },
    ],
    [pendingUsers.length, pendingTxCount, pendingFeedbackCount]
  );

  if (!authReady || (firebaseUser && profileLoading)) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center gap-3 text-slate-600 dark:text-slate-300">
        <Loader2 className="w-7 h-7 animate-spin text-indigo-600 dark:text-indigo-400" />
        <p className="text-sm font-medium">Đang kết nối hệ thống Tổ dân phố 5...</p>
      </div>
    );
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
      >
        {firestoreError && (
          <div className="mb-6 flex items-start gap-3 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-sm text-amber-800 dark:text-amber-200">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <div className="flex-1">
              <p className="font-semibold">Cảnh báo kết nối Firestore</p>
              <p className="mt-0.5 text-xs leading-relaxed">{firestoreError}</p>
            </div>
          </div>
        )}

        {isAdmin ? (
          <>
            {adminTab === 'residents' && (
              <ResidentManagementView
                households={households}
                members={members}
                feedbacks={feedbacks}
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
            {adminTab === 'announcements' && (
              <AnnouncementManagerView
                user={currentUser}
                announcements={announcements}
                onToast={addToast}
              />
            )}
          </>
        ) : (
          <>
            {residentTab === 'profile' && (
              <HouseholdProfileView
                user={currentUser}
                household={residentHousehold}
                members={members}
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
