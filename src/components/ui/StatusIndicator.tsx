import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  XCircle,
} from 'lucide-react';
import { FeedbackStatus, TransactionStatus } from '@/src/types/models';

export const TransactionStatusTag: React.FC<{ status: TransactionStatus }> = ({ status }) => {
  switch (status) {
    case 'paid':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60 whitespace-nowrap shrink-0">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Đã thanh toán
        </span>
      );
    case 'pending':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60 whitespace-nowrap shrink-0">
          <Clock className="w-3.5 h-3.5" />
          Chờ xác nhận
        </span>
      );
    case 'rejected':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200/80 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60 whitespace-nowrap shrink-0">
          <XCircle className="w-3.5 h-3.5" />
          Từ chối
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200/80 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60 whitespace-nowrap shrink-0">
          <AlertCircle className="w-3.5 h-3.5" />
          Chưa thanh toán
        </span>
      );
  }
};

export const FeedbackStatusTag: React.FC<{ status: FeedbackStatus }> = ({ status }) => {
  switch (status) {
    case 'resolved':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60 whitespace-nowrap shrink-0">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Đã giải quyết
        </span>
      );
    case 'processing':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200/80 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/60 whitespace-nowrap shrink-0">
          <Loader2 className="w-3.5 h-3.5" />
          Đang xử lý
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60 whitespace-nowrap shrink-0">
          <Clock className="w-3.5 h-3.5" />
          Chờ xử lý
        </span>
      );
  }
};
