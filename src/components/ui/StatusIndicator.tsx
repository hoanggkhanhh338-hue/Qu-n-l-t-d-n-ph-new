import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Home,
  Loader2,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  ShieldHalf,
  XCircle,
} from 'lucide-react';
import {
  FeedbackStatus,
  MemberResidencyStatus,
  TransactionStatus,
  VNeIDStatus,
} from '@/src/types/models';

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

export const VNeIDStatusBadge: React.FC<{ status?: VNeIDStatus }> = ({ status }) => {
  const effective = status ?? 'Chưa định danh';
  switch (effective) {
    case 'Đã định danh mức 2':
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60 whitespace-nowrap">
          <ShieldCheck className="w-3 h-3 shrink-0" />
          VNeID mức 2
        </span>
      );
    case 'Đã định danh mức 1':
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-200/80 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/60 whitespace-nowrap">
          <ShieldHalf className="w-3 h-3 shrink-0" />
          VNeID mức 1
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-600 border border-slate-200/80 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 whitespace-nowrap">
          <ShieldAlert className="w-3 h-3 shrink-0" />
          Chưa định danh
        </span>
      );
  }
};

export const MemberResidencyBadge: React.FC<{ status?: MemberResidencyStatus }> = ({
  status,
}) => {
  const effective = status ?? 'Thường trú';
  switch (effective) {
    case 'Thường trú':
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-blue-50 text-blue-700 border border-blue-200/80 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/60 whitespace-nowrap">
          <Home className="w-3 h-3 shrink-0" />
          Thường trú
        </span>
      );
    case 'Tạm trú':
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-200/80 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/60 whitespace-nowrap">
          <MapPin className="w-3 h-3 shrink-0" />
          Tạm trú
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-amber-50 text-amber-700 border border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60 whitespace-nowrap">
          <Clock className="w-3 h-3 shrink-0" />
          Tạm vắng
        </span>
      );
  }
};
