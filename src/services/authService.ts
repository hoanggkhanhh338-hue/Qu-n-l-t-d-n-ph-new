import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  updateProfile,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  setDoc,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '@/src/lib/firebase';
import { AccountMatchResult, Household, Member, User } from '@/src/types/models';
import { generateId } from '@/src/utils/formatters';

export const ADMIN_EMAIL = 'admin@tdp5.vn';

export interface LoginResponse {
  success: boolean;
  user?: User;
  error?: string;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  phone: string;
  cccd: string;
  householdCode: string;
  houseNumber: string;
  password: string;
}

export interface ApproveUserResult {
  memberAdded: boolean;
  householdFound: boolean;
  householdCode?: string;
}

function mapAuthErrorToVietnamese(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: string }).code)
      : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'Địa chỉ email không đúng định dạng.';
    case 'auth/user-disabled':
      return 'Tài khoản này đã bị vô hiệu hóa.';
    case 'auth/user-not-found':
      return 'Không tìm thấy tài khoản với email này.';
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Email hoặc mật khẩu không chính xác. Vui lòng kiểm tra lại.';
    case 'auth/email-already-in-use':
      return 'Địa chỉ email này đã được đăng ký trước đó.';
    case 'auth/weak-password':
      return 'Mật khẩu quá yếu. Vui lòng dùng mật khẩu có ít nhất 6 ký tự.';
    case 'auth/too-many-requests':
      return 'Bạn đã thao tác quá nhiều lần. Vui lòng thử lại sau ít phút.';
    case 'auth/requires-recent-login':
      return 'Phiên đăng nhập đã lâu, vui lòng đăng xuất và đăng nhập lại trước khi đổi mật khẩu.';
    case 'auth/network-request-failed':
      return 'Lỗi kết nối mạng. Vui lòng kiểm tra đường truyền Internet.';
    default:
      return error instanceof Error ? error.message : 'Đã có lỗi xảy ra khi xác thực.';
  }
}

async function ensureUserDocument(
  fbUser: FirebaseUser,
  overrides?: Partial<Omit<User, 'id'>>
): Promise<User> {
  const userRef = doc(db, 'users', fbUser.uid);
  const normalizedEmail = (fbUser.email || overrides?.email || '').trim().toLowerCase();
  const isAdmin = normalizedEmail === ADMIN_EMAIL;

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const existing = snap.data() as User;
      // Ensure admin@tdp5.vn always keeps active admin privileges
      if (isAdmin && (existing.role !== 'admin' || existing.status !== 'active')) {
        const upgraded: User = {
          ...existing,
          role: 'admin',
          status: 'active',
        };
        await updateDoc(userRef, {
          role: 'admin',
          status: 'active',
          rejectionReason: deleteField(),
        });
        return upgraded;
      }
      return { ...existing, id: snap.id };
    }

    const newProfile: User = {
      id: fbUser.uid,
      fullName:
        overrides?.fullName ||
        fbUser.displayName ||
        (isAdmin ? 'Trần Quang Minh' : 'Cư dân Tổ 5'),
      email: normalizedEmail,
      phone: overrides?.phone || (isAdmin ? '0903 456 789' : ''),
      cccd: overrides?.cccd || (isAdmin ? '001068001122' : ''),
      householdCode:
        overrides?.householdCode || (isAdmin ? 'TDP5-000' : 'TDP5-001'),
      houseNumber:
        overrides?.houseNumber || (isAdmin ? 'Nhà văn hóa Tổ 5' : ''),
      role: isAdmin ? 'admin' : 'resident',
      status: isAdmin ? 'active' : 'pending',
      createdAt: new Date().toISOString(),
    };

    await setDoc(userRef, newProfile);
    return newProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${fbUser.uid}`);
  }
}

export const authService = {
  onAuthChange(callback: (fbUser: FirebaseUser | null) => void): Unsubscribe {
    return onAuthStateChanged(auth, callback);
  },

  subscribeCurrentUserProfile(
    uid: string,
    onData: (user: User | null) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    const path = `users/${uid}`;
    const userRef = doc(db, 'users', uid);
    return onSnapshot(
      userRef,
      (snap) => {
        if (!snap.exists()) {
          onData(null);
          return;
        }
        const data = snap.data() as User;
        onData({ ...data, id: snap.id });
      },
      (error) => {
        if (onError) onError(error);
        else handleFirestoreError(error, OperationType.GET, path);
      }
    );
  },

  subscribeAllUsers(
    onData: (users: User[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    const path = 'users';
    const q = query(collection(db, path), limit(250));
    return onSnapshot(
      q,
      (snapshot) => {
        const users = snapshot.docs.map((d) => ({
          ...(d.data() as User),
          id: d.id,
        }));
        users.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        onData(users);
      },
      (error) => {
        if (onError) onError(error);
        else handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  },

  async login(email: string, password: string): Promise<LoginResponse> {
    const normalizedEmail = email.trim().toLowerCase();
    try {
      const cred = await signInWithEmailAndPassword(auth, normalizedEmail, password);
      const profile = await ensureUserDocument(cred.user);
      return { success: true, user: profile };
    } catch (error) {
      return { success: false, error: mapAuthErrorToVietnamese(error) };
    }
  },

  async quickLoginAdmin(defaultPassword: string = '123456'): Promise<LoginResponse> {
    try {
      const cred = await signInWithEmailAndPassword(auth, ADMIN_EMAIL, defaultPassword);
      const profile = await ensureUserDocument(cred.user);
      return { success: true, user: profile };
    } catch {
      // If admin@tdp5.vn doesn't exist in Firebase Auth yet, bootstrap it once
      try {
        const created = await createUserWithEmailAndPassword(
          auth,
          ADMIN_EMAIL,
          defaultPassword
        );
        await updateProfile(created.user, { displayName: 'Trần Quang Minh' });
        const profile = await ensureUserDocument(created.user, {
          fullName: 'Trần Quang Minh',
          email: ADMIN_EMAIL,
          phone: '0903 456 789',
          cccd: '001068001122',
          householdCode: 'TDP5-000',
          houseNumber: 'Nhà văn hóa Tổ 5',
        });
        return { success: true, user: profile };
      } catch (createErr) {
        const code =
          typeof createErr === 'object' && createErr !== null && 'code' in createErr
            ? String((createErr as { code?: string }).code)
            : '';
        if (code === 'auth/email-already-in-use') {
          return {
            success: false,
            error:
              'Tài khoản admin@tdp5.vn đã tồn tại với mật khẩu khác. Vui lòng nhập mật khẩu vào ô bên dưới để đăng nhập.',
          };
        }
        return { success: false, error: mapAuthErrorToVietnamese(createErr) };
      }
    }
  },

  async quickLoginResident(defaultPassword: string = '123456'): Promise<LoginResponse> {
    const residentEmail = 'nguyenvanan@gmail.com';
    try {
      const cred = await signInWithEmailAndPassword(auth, residentEmail, defaultPassword);
      const profile = await ensureUserDocument(cred.user);
      return { success: true, user: profile };
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: string }).code)
          : '';
      if (code === 'auth/invalid-credential' || code === 'auth/user-not-found') {
        return {
          success: false,
          error:
            'Tài khoản cư dân nguyenvanan@gmail.com chưa được đăng ký hoặc chưa được Tổ trưởng duyệt. Bạn có thể đăng ký ở tab "Đăng ký cư dân" rồi dùng tài khoản admin@tdp5.vn để phê duyệt.',
        };
      }
      return { success: false, error: mapAuthErrorToVietnamese(error) };
    }
  },

  async registerResident(
    payload: RegisterPayload
  ): Promise<{ success: boolean; user?: User; error?: string }> {
    const normalizedEmail = payload.email.trim().toLowerCase();
    try {
      const cred = await createUserWithEmailAndPassword(
        auth,
        normalizedEmail,
        payload.password
      );
      await updateProfile(cred.user, { displayName: payload.fullName.trim() });

      const profile = await ensureUserDocument(cred.user, {
        fullName: payload.fullName.trim(),
        email: normalizedEmail,
        phone: payload.phone.trim(),
        cccd: payload.cccd.trim(),
        householdCode: payload.householdCode.trim().toUpperCase(),
        houseNumber: payload.houseNumber.trim(),
      });

      return { success: true, user: profile };
    } catch (error) {
      return { success: false, error: mapAuthErrorToVietnamese(error) };
    }
  },

  async logout(): Promise<void> {
    await signOut(auth);
  },

  async changePassword(
    currentPassword: string,
    newPassword: string
  ): Promise<{ success: boolean; error?: string }> {
    const fbUser = auth.currentUser;
    if (!fbUser || !fbUser.email) {
      return { success: false, error: 'Phiên đăng nhập không hợp lệ.' };
    }
    if (newPassword.length < 6) {
      return { success: false, error: 'Mật khẩu mới cần có ít nhất 6 ký tự.' };
    }

    try {
      const credential = EmailAuthProvider.credential(fbUser.email, currentPassword);
      await reauthenticateWithCredential(fbUser, credential);
      await updatePassword(fbUser, newPassword);
      return { success: true };
    } catch (error) {
      return { success: false, error: mapAuthErrorToVietnamese(error) };
    }
  },

  async approveUser(userId: string): Promise<ApproveUserResult> {
    const path = `users/${userId}`;
    try {
      const userRef = doc(db, 'users', userId);
      const userSnap = await getDoc(userRef);
      if (!userSnap.exists()) {
        throw new Error('Không tìm thấy hồ sơ người dùng cần phê duyệt.');
      }

      const userData = userSnap.data() as User;
      const normalizedHouseholdCode = (userData.householdCode || '').trim().toUpperCase();
      const cleanCccd = (userData.cccd || '').trim();

      const batch = writeBatch(db);
      batch.update(userRef, {
        status: 'active',
        rejectionReason: deleteField(),
      });

      let householdFound = false;
      let memberAdded = false;
      let matchedHouseholdCode: string | undefined;

      if (normalizedHouseholdCode) {
        const hhQuery = query(
          collection(db, 'households'),
          where('code', '==', normalizedHouseholdCode),
          limit(1)
        );
        const hhSnap = await getDocs(hhQuery);

        if (!hhSnap.empty) {
          householdFound = true;
          const hhDoc = hhSnap.docs[0];
          const hhData = hhDoc.data() as Household;
          matchedHouseholdCode = hhData.code;

          const embeddedMembers: Member[] = Array.isArray(hhData.members)
            ? hhData.members
            : [];
          const membersSnap = await getDocs(
            query(collection(db, 'members'), where('householdId', '==', hhDoc.id))
          );
          const collectionMembers: Member[] = membersSnap.docs.map((d) => ({
            ...(d.data() as Member),
            id: d.id,
          }));

          const existingById = new Map<string, Member>();
          for (const m of collectionMembers) {
            existingById.set(m.id, m);
          }
          for (const m of embeddedMembers) {
            if (m && m.id && !existingById.has(m.id)) {
              existingById.set(m.id, m);
            }
          }
          const currentMembers = Array.from(existingById.values());

          const cccdExists =
            cleanCccd.length > 0 &&
            (embeddedMembers.some((m) => (m.cccd || '').trim() === cleanCccd) ||
              collectionMembers.some((m) => (m.cccd || '').trim() === cleanCccd));

          if (!cccdExists) {
            const newMemberId = generateId('mem');
            const newMember: Member = {
              id: newMemberId,
              householdId: hhDoc.id,
              fullName: (userData.fullName || '').trim(),
              relationship: 'Thành viên',
              dob: '',
              cccd: cleanCccd,
              occupation: 'Chưa cập nhật',
              ...(userData.phone?.trim() ? { phone: userData.phone.trim() } : {}),
              ...(userData.email?.trim() ? { email: userData.email.trim() } : {}),
            };

            const sanitizedMembers = [...currentMembers, newMember].map((m) =>
              Object.fromEntries(
                Object.entries(m).filter(([, v]) => v !== undefined)
              )
            );

            batch.set(doc(db, 'members', newMemberId), newMember);
            batch.update(hhDoc.ref, {
              members: sanitizedMembers,
            });
            memberAdded = true;
          }
        }
      }

      await batch.commit();
      return {
        memberAdded,
        householdFound,
        householdCode: matchedHouseholdCode,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async rejectUser(userId: string, reason: string): Promise<void> {
    const path = `users/${userId}`;
    try {
      await updateDoc(doc(db, 'users', userId), {
        status: 'rejected',
        rejectionReason:
          reason.trim() || 'Thông tin khai báo chưa trùng khớp dữ liệu hộ khẩu.',
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  matchUserWithPopulation(
    user: User,
    households: Household[],
    members: Member[]
  ): AccountMatchResult {
    const matchedHousehold = households.find(
      (h) => h.code.toLowerCase() === user.householdCode.trim().toLowerCase()
    );
    const matchedMember =
      members.find((m) => m.cccd.trim() === user.cccd.trim()) ??
      matchedHousehold?.members?.find((m) => (m.cccd || '').trim() === user.cccd.trim());

    if (matchedHousehold && matchedMember && matchedMember.householdId === matchedHousehold.id) {
      return {
        matched: true,
        householdFound: true,
        cccdMatched: true,
        householdHeadName: matchedHousehold.headName,
        memberName: matchedMember.fullName,
        summary: `Khớp mã hộ ${matchedHousehold.code} (Chủ hộ: ${matchedHousehold.headName}) và CCCD nhân khẩu ${matchedMember.fullName}`,
      };
    }

    if (matchedHousehold && !matchedMember) {
      return {
        matched: false,
        householdFound: true,
        cccdMatched: false,
        householdHeadName: matchedHousehold.headName,
        summary: `Tìm thấy hộ ${matchedHousehold.code}, nhưng số CCCD chưa có trong danh sách nhân khẩu hộ này`,
      };
    }

    if (!matchedHousehold && matchedMember) {
      return {
        matched: false,
        householdFound: false,
        cccdMatched: true,
        memberName: matchedMember.fullName,
        summary: `Tìm thấy CCCD của ${matchedMember.fullName}, nhưng mã hộ khai báo (${user.householdCode}) chưa khớp`,
      };
    }

    return {
      matched: false,
      householdFound: false,
      cccdMatched: false,
      summary: `Mã hộ ${user.householdCode} và CCCD chưa tồn tại trong sổ hộ khẩu Tổ 5`,
    };
  },
};
