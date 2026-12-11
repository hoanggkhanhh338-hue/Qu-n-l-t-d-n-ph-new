import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  setDoc,
  Unsubscribe,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '@/src/lib/firebase';
import {
  EmergencyAlert,
  EmergencyCategory,
  EmergencyStatus,
  HotlineCategory,
  HotlineContact,
} from '@/src/types/models';
import { generateId } from '@/src/utils/formatters';

export const emergencyService = {
  subscribeAllEmergencies(
    onData: (alerts: EmergencyAlert[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    const path = 'emergencies';
    const q = query(collection(db, path), limit(200));
    return onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({
          ...(d.data() as EmergencyAlert),
          id: d.id,
        }));
        items.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        onData(items);
      },
      (error) => {
        if (onError) onError(error);
        else handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  },

  subscribeEmergenciesByUser(
    userId: string,
    onData: (alerts: EmergencyAlert[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    const path = 'emergencies';
    const q = query(
      collection(db, path),
      where('userId', '==', userId),
      limit(50)
    );
    return onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({
          ...(d.data() as EmergencyAlert),
          id: d.id,
        }));
        items.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        onData(items);
      },
      (error) => {
        if (onError) onError(error);
        else handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  },

  async createEmergencyAlert(payload: {
    userId: string;
    householdId: string;
    householdCode: string;
    residentName: string;
    phone: string;
    address: string;
    category: EmergencyCategory;
    description: string;
    attachmentUrl?: string;
    attachmentName?: string;
  }): Promise<EmergencyAlert> {
    const id = generateId('sos');
    const path = `emergencies/${id}`;
    const now = new Date().toISOString();
    const alert: EmergencyAlert = {
      id,
      userId: payload.userId,
      householdId: payload.householdId,
      householdCode: payload.householdCode,
      residentName: payload.residentName.trim(),
      phone: payload.phone.trim(),
      address: payload.address.trim(),
      category: payload.category,
      description: payload.description.trim(),
      ...(payload.attachmentUrl ? { attachmentUrl: payload.attachmentUrl } : {}),
      ...(payload.attachmentName ? { attachmentName: payload.attachmentName } : {}),
      status: 'active',
      createdAt: now,
      updatedAt: now,
    };
    try {
      await setDoc(doc(db, 'emergencies', id), alert);
      return alert;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async updateEmergencyStatus(
    id: string,
    status: EmergencyStatus,
    adminNote?: string
  ): Promise<void> {
    const path = `emergencies/${id}`;
    try {
      await updateDoc(doc(db, 'emergencies', id), {
        status,
        updatedAt: new Date().toISOString(),
        ...(adminNote !== undefined ? { adminNote: adminNote.trim() } : {}),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  subscribeHotlines(
    onData: (hotlines: HotlineContact[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    const path = 'hotlines';
    const q = query(collection(db, path), limit(100));
    return onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({
          ...(d.data() as HotlineContact),
          id: d.id,
        }));
        items.sort((a, b) => (a.priority ?? 99) - (b.priority ?? 99));
        onData(items);
      },
      (error) => {
        if (onError) onError(error);
        else handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  },

  async createHotline(payload: {
    name: string;
    role: string;
    phone: string;
    category: HotlineCategory;
    note?: string;
    priority: number;
  }): Promise<HotlineContact> {
    const id = generateId('hot');
    const path = `hotlines/${id}`;
    const item: HotlineContact = {
      id,
      name: payload.name.trim(),
      role: payload.role.trim(),
      phone: payload.phone.trim(),
      category: payload.category,
      ...(payload.note?.trim() ? { note: payload.note.trim() } : {}),
      priority: Number.isFinite(payload.priority) ? payload.priority : 1,
      createdAt: new Date().toISOString(),
    };
    try {
      await setDoc(doc(db, 'hotlines', id), item);
      return item;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async updateHotline(
    id: string,
    updates: Partial<
      Pick<HotlineContact, 'name' | 'role' | 'phone' | 'category' | 'note' | 'priority'>
    >
  ): Promise<void> {
    const path = `hotlines/${id}`;
    try {
      const cleanUpdates: Record<string, unknown> = {};
      if (updates.name !== undefined) cleanUpdates.name = updates.name.trim();
      if (updates.role !== undefined) cleanUpdates.role = updates.role.trim();
      if (updates.phone !== undefined) cleanUpdates.phone = updates.phone.trim();
      if (updates.category !== undefined) cleanUpdates.category = updates.category;
      if (updates.note !== undefined) cleanUpdates.note = updates.note.trim();
      if (updates.priority !== undefined) cleanUpdates.priority = updates.priority;
      await updateDoc(doc(db, 'hotlines', id), cleanUpdates);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async deleteHotline(id: string): Promise<void> {
    const path = `hotlines/${id}`;
    try {
      await deleteDoc(doc(db, 'hotlines', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },
};
