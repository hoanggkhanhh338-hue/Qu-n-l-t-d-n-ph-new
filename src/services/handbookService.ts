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
import { HandbookArticle, HandbookCategory } from '@/src/types/models';
import { generateId } from '@/src/utils/formatters';

export const handbookService = {
  subscribeHandbooks(
    onData: (articles: HandbookArticle[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    const path = 'handbooks';
    const q = query(collection(db, path), limit(150));
    return onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({
          ...(d.data() as HandbookArticle),
          id: d.id,
        }));
        items.sort(
          (a, b) =>
            new Date(b.updatedAt || b.createdAt).getTime() -
            new Date(a.updatedAt || a.createdAt).getTime()
        );
        onData(items);
      },
      (error) => {
        if (onError) onError(error);
        else handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  },

  async createArticle(payload: {
    title: string;
    category: HandbookCategory;
    summary: string;
    content: string;
    authorName: string;
  }): Promise<HandbookArticle> {
    const id = generateId('hb');
    const path = `handbooks/${id}`;
    const now = new Date().toISOString();
    const article: HandbookArticle = {
      id,
      title: payload.title.trim(),
      category: payload.category,
      summary: payload.summary.trim(),
      content: payload.content.trim(),
      authorName: payload.authorName,
      createdAt: now,
      updatedAt: now,
    };
    try {
      await setDoc(doc(db, 'handbooks', id), article);
      return article;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async updateArticle(
    id: string,
    updates: Partial<Pick<HandbookArticle, 'title' | 'category' | 'summary' | 'content'>>
  ): Promise<void> {
    const path = `handbooks/${id}`;
    try {
      const cleanUpdates: Record<string, unknown> = {
        updatedAt: new Date().toISOString(),
      };
      if (updates.title !== undefined) cleanUpdates.title = updates.title.trim();
      if (updates.category !== undefined) cleanUpdates.category = updates.category;
      if (updates.summary !== undefined) cleanUpdates.summary = updates.summary.trim();
      if (updates.content !== undefined) cleanUpdates.content = updates.content.trim();
      await updateDoc(doc(db, 'handbooks', id), cleanUpdates);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async deleteArticle(id: string): Promise<void> {
    const path = `handbooks/${id}`;
    try {
      await deleteDoc(doc(db, 'handbooks', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },
};
