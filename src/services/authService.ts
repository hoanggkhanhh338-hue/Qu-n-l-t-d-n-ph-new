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
import {
  AccountMatchResult,
  Gender,
  Household,
  Member,
  User,
  VNeIDStatus,
} from '@/src/types/models';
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
        (isAdmin ? 'Ban Quản Lý Tổ Dân Phố 5' : 'Cư dân Tổ dân phố 5'),
      email: normalizedEmail,
      phone: overrides?.phone || '',
      cccd: overrides?.cccd || '',
      householdCode: overrides?.householdCode || (isAdmin ? 'BQL-TDP5' : ''),
      houseNumber:
        overrides?.houseNumber ||
        (isAdmin ? 'Nhà văn hóa Tổ dân phố 5 - P. Thiên Hương' : ''),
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

  async updatePersonalProfile(
    userId: string,
    updates: {
      fullName: string;
      phone: string;
      email?: string;
      householdCode?: string;
      dob?: string;
      gender?: Gender;
      occupation?: string;
      vneidStatus?: VNeIDStatus;
      avatarUrl?: string;
    },
    linkedMember?: Member
  ): Promise<void> {
    const path = `users/${userId}`;
    try {
      const userRef = doc(db, 'users', userId);
      const userSnap = await getDoc(userRef);
      if (!userSnap.exists()) {
        throw new Error('Không tìm thấy hồ sơ tài khoản để cập nhật.');
      }

      const existingUser = userSnap.data() as User;
      const cleanFullName = updates.fullName.trim();
      const cleanPhone = updates.phone.trim();
      const cleanEmail = (
        updates.email !== undefined ? updates.email : existingUser.email || ''
      )
        .trim()
        .toLowerCase();
      const cleanCccd = (existingUser.cccd || '').trim();
      const normalizedHouseholdCode = (
        updates.householdCode ||
        existingUser.householdCode ||
        ''
      )
        .trim()
        .toUpperCase();

      const cleanUpdates: Record<string, unknown> = {
        fullName: cleanFullName,
        phone: cleanPhone,
      };
      if (updates.email !== undefined && cleanEmail) {
        cleanUpdates.email = cleanEmail;
      }
      if (updates.dob !== undefined) cleanUpdates.dob = updates.dob;
      if (updates.gender !== undefined) cleanUpdates.gender = updates.gender;
      if (updates.occupation !== undefined) {
        cleanUpdates.occupation = updates.occupation.trim();
      }
      if (updates.vneidStatus !== undefined) {
        cleanUpdates.vneidStatus = updates.vneidStatus;
      }
      if (updates.avatarUrl !== undefined) {
        cleanUpdates.avatarUrl = updates.avatarUrl;
      }

      const batch = writeBatch(db);
      batch.update(userRef, cleanUpdates);

      // Locate matching household document by householdCode (with linkedMember.householdId fallback)
      let hhDocSnap = null;
      if (normalizedHouseholdCode) {
        const hhSnap = await getDocs(
          query(
            collection(db, 'households'),
            where('code', '==', normalizedHouseholdCode),
            limit(1)
          )
        );
        if (!hhSnap.empty) {
          hhDocSnap = hhSnap.docs[0];
        }
      }
      if (!hhDocSnap && linkedMember?.householdId) {
        const fallbackSnap = await getDoc(doc(db, 'households', linkedMember.householdId));
        if (fallbackSnap.exists()) {
          hhDocSnap = fallbackSnap;
        }
      }

      const isSameMember = (m: Member): boolean => {
        const memberCccd = (m.cccd || '').trim();
        const memberEmail = (m.email || '').trim().toLowerCase();
        if (cleanCccd && memberCccd && memberCccd === cleanCccd) return true;
        if (m.uid === userId || m.id === userId) return true;
        if (linkedMember && m.id === linkedMember.id) return true;
        if (cleanEmail && memberEmail && memberEmail === cleanEmail) return true;
        return false;
      };

      if (hhDocSnap) {
        const hhData = hhDocSnap.data() as Household;
        const embeddedMembers: Member[] = Array.isArray(hhData.members)
          ? hhData.members
          : [];

        const membersSnap = await getDocs(
          query(collection(db, 'members'), where('householdId', '==', hhDocSnap.id))
        );
        const collectionMembers: Member[] = membersSnap.docs.map((d) => ({
          ...(d.data() as Member),
          id: d.id,
        }));

        const mergedById = new Map<string, Member>();
        for (const m of embeddedMembers) {
          if (m && m.id) mergedById.set(m.id, m);
        }
        for (const m of collectionMembers) {
          const prev = mergedById.get(m.id);
          mergedById.set(m.id, prev ? { ...prev, ...m } : m);
        }

        const mergedMembers = Array.from(mergedById.values());
        let matchedTarget: Member | undefined = mergedMembers.find(isSameMember);

        // Fallback if embedded array had an item without an id
        if (!matchedTarget) {
          matchedTarget = embeddedMembers.find(isSameMember);
        }

        if (matchedTarget) {
          const syncedFields: Record<string, unknown> = {
            uid: userId,
            fullName: cleanFullName,
            phone: cleanPhone,
          };
          if (cleanEmail) syncedFields.email = cleanEmail;
          if (updates.dob !== undefined) syncedFields.dob = updates.dob;
          if (updates.gender !== undefined) syncedFields.gender = updates.gender;
          if (updates.occupation !== undefined) {
            syncedFields.occupation = updates.occupation.trim();
          }
          if (updates.vneidStatus !== undefined) {
            syncedFields.vneidStatus = updates.vneidStatus;
          }

          const updatedMemberObj: Member = {
            ...matchedTarget,
            ...(syncedFields as Partial<Member>),
          };

          const baseList =
            mergedMembers.length > 0 ? mergedMembers : embeddedMembers;
          const nextMembers = baseList
            .map((m) =>
              m.id === matchedTarget?.id || isSameMember(m)
                ? { ...m, ...updatedMemberObj }
                : m
            )
            .map((m) =>
              Object.fromEntries(
                Object.entries(m).filter(([, v]) => v !== undefined)
              )
            );

          const hhUpdates: Record<string, unknown> = {
            members: nextMembers,
          };
          if (matchedTarget.relationship === 'Chủ hộ') {
            hhUpdates.headName = cleanFullName;
            if (cleanPhone) {
              hhUpdates.phone = cleanPhone;
            }
          }
          batch.update(hhDocSnap.ref, hhUpdates);

          const existsInCollection = collectionMembers.some(
            (cm) => cm.id === matchedTarget?.id
          );
          if (existsInCollection && matchedTarget.id) {
            batch.update(doc(db, 'members', matchedTarget.id), syncedFields);
          }
        }
      } else if (linkedMember) {
        const memberUpdates: Record<string, unknown> = {
          uid: userId,
          fullName: cleanFullName,
          phone: cleanPhone,
        };
        if (cleanEmail) memberUpdates.email = cleanEmail;
        if (updates.dob !== undefined) memberUpdates.dob = updates.dob;
        if (updates.gender !== undefined) memberUpdates.gender = updates.gender;
        if (updates.occupation !== undefined) {
          memberUpdates.occupation = updates.occupation.trim();
        }
        if (updates.vneidStatus !== undefined) {
          memberUpdates.vneidStatus = updates.vneidStatus;
        }
        batch.update(doc(db, 'members', linkedMember.id), memberUpdates);
      }

      await batch.commit();

      if (auth.currentUser && auth.currentUser.uid === userId && cleanFullName) {
        try {
          await updateProfile(auth.currentUser, { displayName: cleanFullName });
        } catch {
          // Non-blocking Auth displayName update
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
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
              uid: userId,
              householdId: hhDoc.id,
              fullName: (userData.fullName || '').trim(),
              relationship: 'Thành viên',
              dob: userData.dob || '',
              ...(userData.gender ? { gender: userData.gender } : {}),
              cccd: cleanCccd,
              occupation: userData.occupation?.trim() || 'Chưa cập nhật',
              vneidStatus: userData.vneidStatus || 'Chưa định danh',
              residencyStatus: hhData.residencyType === 'Tạm trú' ? 'Tạm trú' : 'Thường trú',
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
