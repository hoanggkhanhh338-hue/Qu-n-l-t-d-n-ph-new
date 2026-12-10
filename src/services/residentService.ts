import {
  collection,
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
import { db, handleFirestoreError, OperationType } from '@/src/lib/firebase';
import { Household, Member } from '@/src/types/models';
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

      if (householdId) {
        const membersSnap = await getDocs(
          query(collection(db, 'members'), where('householdId', '==', householdId))
        );
        const nextMembers = membersSnap.docs
          .map((d) => {
            const base = { ...(d.data() as Member), id: d.id };
            return d.id === id ? { ...base, ...cleanUpdates } : base;
          })
          .map((m) =>
            Object.fromEntries(Object.entries(m).filter(([, v]) => v !== undefined))
          );
        batch.update(doc(db, 'households', householdId), {
          members: nextMembers,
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
      await updateDoc(doc(db, 'members', member.id), {
        phone: contact.phone.trim(),
        email: contact.email.trim(),
        occupation: contact.occupation.trim(),
      });

      if (member.relationship === 'Chủ hộ' && contact.phone.trim()) {
        await updateDoc(doc(db, 'households', householdId), {
          phone: contact.phone.trim(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },
};
