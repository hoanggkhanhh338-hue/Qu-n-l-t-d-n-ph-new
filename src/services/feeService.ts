import {
  collection,
  deleteField,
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
  FeeCampaign,
  Household,
  Transaction,
  VietQRSettings,
} from '@/src/types/models';
import { generateId } from '@/src/utils/formatters';

export const feeService = {
  subscribeVietQRSettings(
    onData: (settings: VietQRSettings | null) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    const path = 'settings/vietqr';
    return onSnapshot(
      doc(db, 'settings', 'vietqr'),
      (snap) => {
        if (!snap.exists()) {
          onData(null);
          return;
        }
        onData(snap.data() as VietQRSettings);
      },
      (error) => {
        if (onError) onError(error);
        else handleFirestoreError(error, OperationType.GET, path);
      }
    );
  },

  async saveVietQRSettings(settings: VietQRSettings): Promise<void> {
    const path = 'settings/vietqr';
    const payload: VietQRSettings = {
      bankId: settings.bankId.trim().toUpperCase(),
      accountNo: settings.accountNo.trim(),
      accountName: settings.accountName.trim().toUpperCase(),
      updatedAt: new Date().toISOString(),
    };
    try {
      await setDoc(doc(db, 'settings', 'vietqr'), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },
  subscribeCampaigns(
    onData: (campaigns: FeeCampaign[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    const path = 'fee_campaigns';
    const q = query(collection(db, path), limit(100));
    return onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({
          ...(d.data() as FeeCampaign),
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

  subscribeTransactions(
    onData: (transactions: Transaction[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    const path = 'transactions';
    const q = query(collection(db, path), limit(300));
    return onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({
          ...(d.data() as Transaction),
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

  subscribeTransactionsByHousehold(
    householdId: string,
    onData: (transactions: Transaction[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    const path = 'transactions';
    const q = query(
      collection(db, path),
      where('householdId', '==', householdId),
      limit(100)
    );
    return onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({
          ...(d.data() as Transaction),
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

  async createCampaign(
    payload: Omit<FeeCampaign, 'id' | 'createdAt'>
  ): Promise<FeeCampaign> {
    const id = generateId('fee');
    const path = `fee_campaigns/${id}`;
    const newCampaign: FeeCampaign = {
      ...payload,
      id,
      createdAt: new Date().toISOString(),
    };
    try {
      await setDoc(doc(db, 'fee_campaigns', id), newCampaign);
      return newCampaign;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  getCampaignProgress(
    campaignId: string,
    households: Household[],
    transactions: Transaction[]
  ): {
    paidCount: number;
    pendingCount: number;
    totalHouseholds: number;
    collectedAmount: number;
  } {
    const campaignTxs = transactions.filter((t) => t.campaignId === campaignId);
    const paidTxs = campaignTxs.filter((t) => t.status === 'paid');
    const pendingTxs = campaignTxs.filter((t) => t.status === 'pending');

    return {
      paidCount: paidTxs.length,
      pendingCount: pendingTxs.length,
      totalHouseholds: households.length,
      collectedAmount: paidTxs.reduce((sum, tx) => sum + tx.amount, 0),
    };
  },

  async submitPaymentProof(payload: {
    campaignId: string;
    household: Household;
    amount: number;
    proofImageUrl: string;
    note?: string;
    existingTransactionId?: string;
  }): Promise<void> {
    const now = new Date().toISOString();
    const txId =
      payload.existingTransactionId ||
      `tx_${payload.campaignId}_${payload.household.id}`;
    const path = `transactions/${txId}`;

    const txData: Transaction = {
      id: txId,
      campaignId: payload.campaignId,
      householdId: payload.household.id,
      householdCode: payload.household.code,
      headName: payload.household.headName,
      amount: payload.amount,
      status: 'pending',
      proofImageUrl: payload.proofImageUrl,
      ...(payload.note?.trim() ? { note: payload.note.trim() } : {}),
      submittedAt: now,
    };

    try {
      await setDoc(doc(db, 'transactions', txId), txData);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async approveTransaction(txId: string): Promise<void> {
    const path = `transactions/${txId}`;
    try {
      await updateDoc(doc(db, 'transactions', txId), {
        status: 'paid',
        verifiedAt: new Date().toISOString(),
        rejectionReason: deleteField(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async rejectTransaction(txId: string, reason: string): Promise<void> {
    const path = `transactions/${txId}`;
    try {
      await updateDoc(doc(db, 'transactions', txId), {
        status: 'rejected',
        rejectionReason:
          reason.trim() ||
          'Ảnh biên lai chưa rõ nét hoặc sai nội dung chuyển khoản.',
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },
};
