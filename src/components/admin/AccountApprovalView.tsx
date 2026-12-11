import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Search,
  UserCheck,
  UserX,
  XCircle,
} from 'lucide-react';
import { Household, Member, User } from '@/src/types/models';
import { authService } from '@/src/services/authService';
import { formatDateTimeVN } from '@/src/utils/formatters';
import { Modal } from '@/src/components/ui/Modal';

interface AccountApprovalViewProps {
  pendingUsers: User[];
  processedUsers: User[];
  households: Household[];
  members: Member[];
  onToast: (type: 'success' | 'error', message: string) => void;
}

const PAGE_SIZE = 10;

export const AccountApprovalView: React.FC<AccountApprovalViewProps> = ({
  pendingUsers,
  processedUsers,
  households,
  members,
  onToast,
}) => {
  const [rejectingUser, setRejectingUser] = useState<User | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [processingId, setProcessingId] = useState<string | null>(null);

  const [historySearch, setHistorySearch] = useState('');
  const [historyFilter, setHistoryFilter] = useState<'all' | 'active' | 'rejected'>('all');
  const [page, setPage] = useState(1);

  const filteredProcessed = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return processedUsers.filter((u) => {
      if (historyFilter !== 'all' && u.status !== historyFilter) return false;
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.householdCode.toLowerCase().includes(q) ||
        u.cccd.includes(q) ||
        u.email.toLowerCase().includes(q)
      );
    });
  }, [processedUsers, historyFilter, historySearch]);

  const totalPages = Math.max(1, Math.ceil(filteredProcessed.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedProcessed = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredProcessed.slice(start, start + PAGE_SIZE);
  }, [filteredProcessed, safePage]);

  const handleApprove = async (user: User) => {
    setProcessingId(user.id);
    try {
      const result = await authService.approveUser(user.id);
      if (result.memberAdded && result.householdCode) {
        onToast(
          'success',
          `Đã phê duyệt tài khoản ${user.fullName} và tự động thêm vào danh sách thành viên hộ ${result.householdCode}.`
        );
      } else if (result.householdFound && result.householdCode) {
        onToast(
          'success',
          `Đã phê duyệt tài khoản ${user.fullName} (CCCD đã có trong hộ ${result.householdCode}).`
        );
      } else {
        onToast('success', `Đã phê duyệt tài khoản của cư dân ${user.fullName}.`);
      }
    } catch {
      onToast('error', 'Không thể phê duyệt tài khoản. Vui lòng thử lại.');
    } finally {
      setProcessingId(null);
    }
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectingUser) return;
    setProcessingId(rejectingUser.id);
    try {
      await authService.rejectUser(rejectingUser.id, rejectReason);
      onToast('success', `Đã từ chối yêu cầu đăng ký của ${rejectingUser.fullName}.`);
      setRejectingUser(null);
      setRejectReason('');
    } catch {
      onToast('error', 'Không thể cập nhật trạng thái từ chối.');
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-zinc-100 tracking-tight">
          Duyệt tài khoản cư dân
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
          Đối chiếu thông tin đăng ký với sổ hộ khẩu và nhân khẩu điện tử trước khi cấp quyền truy cập.
        </p>
      </div>

      {/* Pending Queue */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
            Yêu cầu đang chờ phê duyệt ({pendingUsers.length})
          </h3>
        </div>

        {pendingUsers.length === 0 ? (
          <div className="rounded-[14px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-10 text-center shadow-sm ring-1 ring-slate-900/[0.04] dark:ring-white/[0.04]">
            <UserCheck className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
            <h4 className="text-base font-semibold text-slate-900 dark:text-zinc-100">
              Không còn tài khoản nào đang chờ duyệt
            </h4>
            <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
              Tất cả yêu cầu đăng ký mới từ cư dân đã được xử lý xong.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {pendingUsers.map((u) => {
              const match = authService.matchUserWithPopulation(u, households, members);
              const busy = processingId === u.id;
              return (
                <div
                  key={u.id}
                  className="rounded-[14px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm ring-1 ring-slate-900/[0.04] dark:ring-white/[0.04] flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                >
                  <div className="space-y-3 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <h4 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-zinc-100">
                        {u.fullName}
                      </h4>
                      {match.matched ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          Khớp dữ liệu hộ khẩu
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Cần kiểm tra đối chiếu
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 text-sm">
                      <div>
                        <p className="text-xs text-slate-500 dark:text-zinc-400">Mã hộ khai báo</p>
                        <p className="font-mono font-semibold text-slate-900 dark:text-zinc-100 tabular-nums">
                          {u.householdCode}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500 dark:text-zinc-400">Số CCCD</p>
                        <p className="font-mono font-semibold text-slate-900 dark:text-zinc-100 tabular-nums">
                          {u.cccd}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500 dark:text-zinc-400">Email / SĐT</p>
                        <p className="text-slate-700 dark:text-zinc-300 truncate">
                          {u.email} · {u.phone}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500 dark:text-zinc-400">Số nhà & Ngày gửi</p>
                        <p className="text-slate-700 dark:text-zinc-300 truncate tabular-nums">
                          {u.houseNumber} · {formatDateTimeVN(u.createdAt)}
                        </p>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-zinc-400 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5">
                      Kết quả đối chiếu tự động: {match.summary}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setRejectingUser(u);
                        setRejectReason('');
                      }}
                      className="flex-1 sm:flex-none min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors whitespace-nowrap disabled:opacity-60 cursor-pointer"
                    >
                      <UserX className="w-4 h-4" />
                      Từ chối
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleApprove(u)}
                      className="flex-1 sm:flex-none min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium bg-[#2563EB] hover:bg-blue-700 text-white transition-colors whitespace-nowrap disabled:opacity-60 cursor-pointer"
                    >
                      <UserCheck className="w-4 h-4" />
                      Phê duyệt
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Processed Accounts Audit Enterprise Table */}
      <div className="space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
            Lịch sử xét duyệt tài khoản ({processedUsers.length})
          </h3>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => {
                  setHistorySearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Tìm tên, mã hộ, CCCD..."
                className="w-full pl-8.5 pr-3 py-1.5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
            <div className="inline-flex p-0.5 rounded-xl bg-slate-200/70 dark:bg-zinc-800/80">
              {(
                [
                  { id: 'all', label: 'Tất cả' },
                  { id: 'active', label: 'Đã kích hoạt' },
                  { id: 'rejected', label: 'Đã từ chối' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setHistoryFilter(opt.id);
                    setPage(1);
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    historyFilter === opt.id
                      ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-zinc-100 shadow-xs'
                      : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-[14px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm ring-1 ring-slate-900/[0.04] dark:ring-white/[0.04] overflow-hidden">
          {filteredProcessed.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-zinc-400">
              Chưa có tài khoản cư dân nào phù hợp trong lịch sử xét duyệt.
            </div>
          ) : (
            <>
              {/* Mobile Stacked Cards (< 768px) */}
              <div className="md:hidden divide-y divide-slate-100 dark:divide-zinc-800/80">
                {paginatedProcessed.map((u) => (
                  <div key={u.id} className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-zinc-100 truncate">
                          {u.fullName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-zinc-400 truncate mt-0.5">
                          {u.email}
                        </p>
                      </div>
                      {u.status === 'active' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60 shrink-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          Đã kích hoạt
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-rose-50 text-rose-700 border border-rose-200/80 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/60 shrink-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                          Đã từ chối
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-slate-600 dark:text-zinc-400">
                      <span>Hộ: <strong className="text-slate-800 dark:text-zinc-200">{u.householdCode}</strong></span>
                      <span>CCCD: {u.cccd}</span>
                    </div>
                    {u.status === 'rejected' && u.rejectionReason && (
                      <p className="text-xs text-rose-600 dark:text-rose-400">
                        Lý do: {u.rejectionReason}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              {/* Desktop Table (md+) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-zinc-950/60 text-xs font-medium text-slate-500 dark:text-zinc-400">
                      <th className="py-3 px-4">Họ tên</th>
                      <th className="py-3 px-4">Mã hộ</th>
                      <th className="py-3 px-4">Số CCCD</th>
                      <th className="py-3 px-4">Email</th>
                      <th className="py-3 px-4">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80 text-sm">
                    {paginatedProcessed.map((u) => (
                      <tr
                        key={u.id}
                        className="hover:bg-slate-50/90 dark:hover:bg-zinc-800/40 transition-colors"
                      >
                        <td className="py-3 px-4 font-medium text-slate-900 dark:text-zinc-100">
                          {u.fullName}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-slate-700 dark:text-zinc-300">
                          {u.householdCode}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-slate-600 dark:text-zinc-400">
                          {u.cccd}
                        </td>
                        <td className="py-3 px-4 text-slate-600 dark:text-zinc-400">{u.email}</td>
                        <td className="py-3 px-4">
                          {u.status === 'active' ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              Đã kích hoạt
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200/80 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/60">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                              Đã từ chối {u.rejectionReason ? `(${u.rejectionReason})` : ''}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {totalPages > 1 && (
                <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-zinc-950/40 flex items-center justify-between text-xs text-slate-500 dark:text-zinc-400">
                  <span className="tabular-nums">
                    Trang {safePage} / {totalPages} ({filteredProcessed.length} tài khoản)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#111827] disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#111827] disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Reject Reason Modal */}
      <Modal
        open={Boolean(rejectingUser)}
        onClose={() => setRejectingUser(null)}
        title={`Từ chối tài khoản ${rejectingUser?.fullName || ''}`}
        subtitle="Nhập lý do từ chối để cư dân nắm rõ thông tin cần điều chỉnh."
      >
        <form onSubmit={handleRejectSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-zinc-300 mb-1.5">
              Lý do từ chối
            </label>
            <textarea
              required
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Ví dụ: Mã hộ khẩu chưa khớp với sổ quản lý Tổ dân phố 5 - Phường Thiên Hương..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-zinc-950 border border-slate-300 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setRejectingUser(null)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={processingId === rejectingUser?.id}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-60 cursor-pointer"
            >
              Xác nhận từ chối
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
