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
  AdminServiceRequest,
  AdminServiceStatus,
  AdminServiceType,
} from '@/src/types/models';
import { generateId } from '@/src/utils/formatters';

export const adminServiceRequestService = {
  subscribeAllRequests(
    onData: (requests: AdminServiceRequest[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    const path = 'adminServices';
    const q = query(collection(db, path), limit(250));
    return onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({
          ...(d.data() as AdminServiceRequest),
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

  subscribeRequestsByUser(
    userId: string,
    onData: (requests: AdminServiceRequest[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    const path = 'adminServices';
    const q = query(
      collection(db, path),
      where('userId', '==', userId),
      limit(100)
    );
    return onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({
          ...(d.data() as AdminServiceRequest),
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

  async createRequest(payload: {
    userId: string;
    householdId: string;
    householdCode: string;
    residentName: string;
    phone: string;
    serviceType: AdminServiceType;
    reason: string;
    attachmentUrl?: string;
    attachmentName?: string;
  }): Promise<AdminServiceRequest> {
    const id = generateId('srv');
    const path = `adminServices/${id}`;
    const now = new Date().toISOString();
    const newItem: AdminServiceRequest = {
      id,
      userId: payload.userId,
      householdId: payload.householdId,
      householdCode: payload.householdCode,
      residentName: payload.residentName.trim(),
      phone: payload.phone.trim(),
      serviceType: payload.serviceType,
      reason: payload.reason.trim(),
      ...(payload.attachmentUrl ? { attachmentUrl: payload.attachmentUrl } : {}),
      ...(payload.attachmentName ? { attachmentName: payload.attachmentName } : {}),
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };
    try {
      await setDoc(doc(db, 'adminServices', id), newItem);
      return newItem;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async updateRequestStatus(
    id: string,
    payload: {
      status: AdminServiceStatus;
      adminNote?: string;
      resultAttachmentUrl?: string;
      resultAttachmentName?: string;
    }
  ): Promise<void> {
    const path = `adminServices/${id}`;
    const now = new Date().toISOString();
    try {
      const updates: Record<string, unknown> = {
        status: payload.status,
        updatedAt: now,
      };
      if (payload.adminNote !== undefined) {
        updates.adminNote = payload.adminNote.trim();
      }
      if (payload.resultAttachmentUrl) {
        updates.resultAttachmentUrl = payload.resultAttachmentUrl;
      }
      if (payload.resultAttachmentName) {
        updates.resultAttachmentName = payload.resultAttachmentName;
      }
      await updateDoc(doc(db, 'adminServices', id), updates);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async deleteRequest(id: string): Promise<void> {
    const path = `adminServices/${id}`;
    try {
      await deleteDoc(doc(db, 'adminServices', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },
};
