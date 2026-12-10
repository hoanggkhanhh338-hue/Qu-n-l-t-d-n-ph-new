import {
  collection,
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
import { Feedback, FeedbackCategory, FeedbackStatus } from '@/src/types/models';
import { generateId } from '@/src/utils/formatters';

export const feedbackService = {
  subscribeFeedbacks(
    onData: (feedbacks: Feedback[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    const path = 'feedbacks';
    const q = query(collection(db, path), limit(200));
    return onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({
          ...(d.data() as Feedback),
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

  subscribeFeedbacksByHousehold(
    householdId: string,
    onData: (feedbacks: Feedback[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    const path = 'feedbacks';
    const q = query(
      collection(db, path),
      where('householdId', '==', householdId),
      limit(100)
    );
    return onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({
          ...(d.data() as Feedback),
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

  async createFeedback(payload: {
    householdId: string;
    householdCode: string;
    residentName: string;
    category: FeedbackCategory;
    title: string;
    content: string;
    attachmentUrl?: string;
    attachmentName?: string;
  }): Promise<Feedback> {
    const id = generateId('fb');
    const path = `feedbacks/${id}`;
    const now = new Date().toISOString();
    const newItem: Feedback = {
      id,
      householdId: payload.householdId,
      householdCode: payload.householdCode,
      residentName: payload.residentName,
      category: payload.category,
      title: payload.title.trim(),
      content: payload.content.trim(),
      ...(payload.attachmentUrl ? { attachmentUrl: payload.attachmentUrl } : {}),
      ...(payload.attachmentName ? { attachmentName: payload.attachmentName } : {}),
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };
    try {
      await setDoc(doc(db, 'feedbacks', id), newItem);
      return newItem;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async updateFeedbackStatusAndReply(
    id: string,
    status: FeedbackStatus,
    adminReply?: string
  ): Promise<void> {
    const path = `feedbacks/${id}`;
    const now = new Date().toISOString();
    try {
      await updateDoc(doc(db, 'feedbacks', id), {
        status,
        updatedAt: now,
        ...(adminReply !== undefined ? { adminReply: adminReply.trim() } : {}),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },
};
