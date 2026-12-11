import {
  collection,
  deleteField,
  doc,
  DocumentSnapshot,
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
import { db, handleFirestoreError, OperationType } from '@/src/lib/firebase';
import { Household, Member, User } from '@/src/types/models';
import { generateId } from '@/src/utils/formatters';

export const residentService = {
  subscribeHouseholds(
    onData: (households: Household[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    const path = 'households';
    const q = query(collection(db, path), limit(250));
    return onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({
          ...(d.data() as Household),
          id: d.id,
        }));
        items.sort((a, b) => a.code.localeCompare(b.code, 'vi'));
        onData(items);
      },
      (error) => {
        if (onError) onError(error);
        else handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  },

  subscribeHouseholdByCode(
    code: string,
    onData: (household: Household | undefined) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    const path = 'households';
    const q = query(
      collection(db, path),
      where('code', '==', code.trim().toUpperCase()),
      limit(1)
    );
    return onSnapshot(
      q,
      (snapshot) => {
        if (snapshot.empty) {
          onData(undefined);
          return;
        }
        const first = snapshot.docs[0];
        onData({ ...(first.data() as Household), id: first.id });
      },
      (error) => {
        if (onError) onError(error);
        else handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  },

  subscribeAllMembers(
    onData: (members: Member[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    const path = 'members';
    const q = query(collection(db, path), limit(500));
    return onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({
          ...(d.data() as Member),
          id: d.id,
        }));
        onData(items);
      },
      (error) => {
        if (onError) onError(error);
        else handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  },

  subscribeMembersByHousehold(
    householdId: string,
    onData: (members: Member[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    const path = 'members';
    const q = query(
      collection(db, path),
      where('householdId', '==', householdId),
      limit(50)
    );
    return onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({
          ...(d.data() as Member),
          id: d.id,
        }));
        onData(items);
      },
      (error) => {
        if (onError) onError(error);
        else handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  },

  async createHousehold(payload: Omit<Household, 'id' | 'createdAt'>): Promise<Household> {
    const id = generateId('hh');
    const path = `households/${id}`;
    const newHousehold: Household = {
      ...payload,
      code: payload.code.trim().toUpperCase(),
      members: payload.members ?? [],
      id,
      createdAt: new Date().toISOString(),
    };
    try {
      await setDoc(doc(db, 'households', id), newHousehold);
      return newHousehold;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async updateHousehold(
    id: string,
    updates: Partial<Omit<Household, 'id' | 'createdAt'>>
  ): Promise<void> {
    const path = `households/${id}`;
    try {
      await updateDoc(doc(db, 'households', id), updates);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async deleteHousehold(id: string): Promise<void> {
    const path = `households/${id}`;
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'households', id));

      const membersSnap = await getDocs(
        query(collection(db, 'members'), where('householdId', '==', id))
      );
      membersSnap.forEach((memberDoc) => {
        batch.delete(memberDoc.ref);
      });

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  async addMember(payload: Omit<Member, 'id'>): Promise<Member> {
    const id = generateId('mem');
    const path = `members/${id}`;
    const cleanPayload: Member = {
      id,
      householdId: payload.householdId,
      fullName: payload.fullName.trim(),
      relationship: payload.relationship.trim(),
      dob: payload.dob,
      ...(payload.gender ? { gender: payload.gender } : {}),
      cccd: payload.cccd.trim(),
      occupation: payload.occupation.trim(),
      vneidStatus: payload.vneidStatus ?? 'Chưa định danh',
      residencyStatus: payload.residencyStatus ?? 'Thường trú',
      ...(payload.phone?.trim() ? { phone: payload.phone.trim() } : {}),
      ...(payload.email?.trim() ? { email: payload.email.trim() } : {}),
    };
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'members', id), cleanPayload);

      const membersSnap = await getDocs(
        query(collection(db, 'members'), where('householdId', '==', payload.householdId))
      );
      const nextMembers = [
        ...membersSnap.docs.map((d) => ({ ...(d.data() as Member), id: d.id })),
        cleanPayload,
      ].map((m) =>
        Object.fromEntries(Object.entries(m).filter(([, v]) => v !== undefined))
      );
      batch.update(doc(db, 'households', payload.householdId), {
        members: nextMembers,
      });

      await batch.commit();
      return cleanPayload;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async updateMember(id: string, updates: Partial<Omit<Member, 'id'>>): Promise<void> {
    const path = `members/${id}`;
    try {
      const cleanUpdates: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(updates)) {
        if (v !== undefined) {
          cleanUpdates[k] = v;
        }
      }
      if ('phone' in updates && !updates.phone?.trim()) {
        cleanUpdates.phone = deleteField();
      }

      const memberRef = doc(db, 'members', id);
      const memberSnap = await getDoc(memberRef);
      if (!memberSnap.exists()) {
        await updateDoc(memberRef, cleanUpdates);
        return;
      }

      const existing = memberSnap.data() as Member;
      const householdId = (updates.householdId || existing.householdId) as string;
      const batch = writeBatch(db);
      batch.update(memberRef, cleanUpdates);

      let householdCode = '';
      if (householdId) {
        const hhRef = doc(db, 'households', householdId);
        const hhSnap = await getDoc(hhRef);
        const hhData = hhSnap.exists() ? (hhSnap.data() as Household) : null;
        householdCode = (hhData?.code || '').trim().toUpperCase();

        const embeddedMembers: Member[] = Array.isArray(hhData?.members)
          ? hhData.members
          : [];
        const membersSnap = await getDocs(
          query(collection(db, 'members'), where('householdId', '==', householdId))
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

        const nextMembers = Array.from(mergedById.values())
          .map((m) => {
            if (m.id !== id) return m;
            const updated: Member = { ...m, ...updates };
            if ('phone' in updates && !updates.phone?.trim()) {
              delete updated.phone;
            }
            return updated;
          })
          .map((m) =>
            Object.fromEntries(Object.entries(m).filter(([, v]) => v !== undefined))
          );

        if (hhSnap.exists()) {
          batch.update(hhRef, {
            members: nextMembers,
          });
        }
      }

      // 2-way sync back to matching users document(s) (matching cccd + householdCode, or uid)
      const candidateCccds = Array.from(
        new Set(
          [existing.cccd, updates.cccd]
            .map((c) => (c || '').trim())
            .filter(Boolean)
        )
      );

      const matchedUserDocs = new Map<string, DocumentSnapshot>();
      for (const targetCccd of candidateCccds) {
        const usersSnap = await getDocs(
          query(collection(db, 'users'), where('cccd', '==', targetCccd))
        );
        usersSnap.docs.forEach((uDoc) => {
          const uData = uDoc.data() as User;
          const uCode = (uData.householdCode || '').trim().toUpperCase();
          if (!householdCode || uCode === householdCode) {
            matchedUserDocs.set(uDoc.id, uDoc);
          }
        });
      }

      if (existing.uid && !matchedUserDocs.has(existing.uid)) {
        const uidSnap = await getDoc(doc(db, 'users', existing.uid));
        if (uidSnap.exists()) {
          const uData = uidSnap.data() as User;
          const uCode = (uData.householdCode || '').trim().toUpperCase();
          if (!householdCode || uCode === householdCode) {
            matchedUserDocs.set(uidSnap.id, uidSnap);
          }
        }
      }

      if (matchedUserDocs.size > 0) {
        const syncedUserUpdates: Record<string, unknown> = {
          fullName: (updates.fullName ?? existing.fullName).trim(),
          vneidStatus: updates.vneidStatus ?? existing.vneidStatus ?? 'Chưa định danh',
          residencyStatus:
            updates.residencyStatus ?? existing.residencyStatus ?? 'Thường trú',
        };
        if (updates.phone !== undefined) {
          syncedUserUpdates.phone = updates.phone.trim();
        } else if ('phone' in updates) {
          syncedUserUpdates.phone = '';
        }
        if (updates.dob !== undefined) {
          syncedUserUpdates.dob = updates.dob;
        }
        if (updates.gender !== undefined) {
          syncedUserUpdates.gender = updates.gender;
        }
        if (updates.occupation !== undefined) {
          syncedUserUpdates.occupation = updates.occupation.trim();
        }
        if (updates.cccd !== undefined && updates.cccd.trim()) {
          syncedUserUpdates.cccd = updates.cccd.trim();
        }
        if (updates.email !== undefined && updates.email.trim()) {
          syncedUserUpdates.email = updates.email.trim().toLowerCase();
        }

        matchedUserDocs.forEach((uDoc) => {
          batch.update(uDoc.ref, syncedUserUpdates);
        });
      }

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async deleteMember(id: string): Promise<void> {
    const path = `members/${id}`;
    try {
      const memberRef = doc(db, 'members', id);
      const memberSnap = await getDoc(memberRef);
      const batch = writeBatch(db);
      batch.delete(memberRef);

      if (memberSnap.exists()) {
        const householdId = (memberSnap.data() as Member).householdId;
        if (householdId) {
          const membersSnap = await getDocs(
            query(collection(db, 'members'), where('householdId', '==', householdId))
          );
          const nextMembers = membersSnap.docs
            .filter((d) => d.id !== id)
            .map((d) => ({ ...(d.data() as Member), id: d.id }))
            .map((m) =>
              Object.fromEntries(Object.entries(m).filter(([, v]) => v !== undefined))
            );
          batch.update(doc(db, 'households', householdId), {
            members: nextMembers,
          });
        }
      }

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  async updatePersonalContact(
    householdId: string,
    member: Member,
    contact: { phone: string; email: string; occupation: string }
  ): Promise<void> {
    const path = `members/${member.id}`;
    try {
      const cleanPhone = contact.phone.trim();
      const cleanEmail = contact.email.trim().toLowerCase();
      const cleanOccupation = contact.occupation.trim();

      const batch = writeBatch(db);
      batch.update(doc(db, 'members', member.id), {
        phone: cleanPhone,
        email: cleanEmail,
        occupation: cleanOccupation,
      });

      const hhRef = doc(db, 'households', householdId);
      const hhSnap = await getDoc(hhRef);
      let householdCode = '';
      if (hhSnap.exists()) {
        const hhData = hhSnap.data() as Household;
        householdCode = (hhData.code || '').trim().toUpperCase();
        const embeddedMembers: Member[] = Array.isArray(hhData.members)
          ? hhData.members
          : [];
        const membersSnap = await getDocs(
          query(collection(db, 'members'), where('householdId', '==', householdId))
        );
        const mergedById = new Map<string, Member>();
        for (const m of embeddedMembers) {
          if (m && m.id) mergedById.set(m.id, m);
        }
        for (const d of membersSnap.docs) {
          const m = { ...(d.data() as Member), id: d.id };
          const prev = mergedById.get(m.id);
          mergedById.set(m.id, prev ? { ...prev, ...m } : m);
        }

        const nextMembers = Array.from(mergedById.values())
          .map((m) =>
            m.id === member.id
              ? { ...m, phone: cleanPhone, email: cleanEmail, occupation: cleanOccupation }
              : m
          )
          .map((m) =>
            Object.fromEntries(Object.entries(m).filter(([, v]) => v !== undefined))
          );

        const hhUpdates: Record<string, unknown> = {
          members: nextMembers,
        };
        if (member.relationship === 'Chủ hộ' && cleanPhone) {
          hhUpdates.phone = cleanPhone;
        }
        batch.update(hhRef, hhUpdates);
      }

      // Sync to matching user doc if this member has an account
      const memberCccd = (member.cccd || '').trim();
      if (memberCccd) {
        const usersSnap = await getDocs(
          query(collection(db, 'users'), where('cccd', '==', memberCccd))
        );
        usersSnap.docs.forEach((uDoc) => {
          const uData = uDoc.data() as User;
          const uCode = (uData.householdCode || '').trim().toUpperCase();
          if (!householdCode || uCode === householdCode) {
            batch.update(uDoc.ref, {
              phone: cleanPhone,
              occupation: cleanOccupation,
            });
          }
        });
      }

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },
};
