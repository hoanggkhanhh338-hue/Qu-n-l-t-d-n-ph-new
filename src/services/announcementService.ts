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
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '@/src/lib/firebase';
import { Announcement, AnnouncementCategory } from '@/src/types/models';
import { generateId } from '@/src/utils/formatters';

export const announcementService = {
  subscribeAnnouncements(
    onData: (announcements: Announcement[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    const path = 'announcements';
    const q = query(collection(db, path), limit(100));
    return onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({
          ...(d.data() as Announcement),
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

  async createAnnouncement(payload: {
    title: string;
    category: AnnouncementCategory;
    content: string;
    attachmentName?: string;
    attachmentUrl?: string;
    authorName: string;
  }): Promise<Announcement> {
    const id = generateId('ann');
    const path = `announcements/${id}`;
    const newItem: Announcement = {
      id,
      title: payload.title.trim(),
      category: payload.category,
      content: payload.content.trim(),
      ...(payload.attachmentName ? { attachmentName: payload.attachmentName } : {}),
      ...(payload.attachmentUrl ? { attachmentUrl: payload.attachmentUrl } : {}),
      authorName: payload.authorName,
      createdAt: new Date().toISOString(),
    };
    try {
      await setDoc(doc(db, 'announcements', id), newItem);
      return newItem;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async updateAnnouncement(
    id: string,
    updates: Partial<
      Pick<
        Announcement,
        'title' | 'category' | 'content' | 'attachmentName' | 'attachmentUrl'
      >
    >
  ): Promise<void> {
    const path = `announcements/${id}`;
    try {
      const cleanUpdates: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(updates)) {
        if (v !== undefined) {
          cleanUpdates[k] = v;
        }
      }
      await updateDoc(doc(db, 'announcements', id), cleanUpdates);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async deleteAnnouncement(id: string): Promise<void> {
    const path = `announcements/${id}`;
    try {
      await deleteDoc(doc(db, 'announcements', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },
};
