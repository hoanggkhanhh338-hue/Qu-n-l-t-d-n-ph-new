import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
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
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
          Duyệt tài khoản cư dân
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Đối chiếu thông tin đăng ký với sổ hộ khẩu và nhân khẩu điện tử trước khi cấp quyền truy cập.
        </p>
      </div>

      {/* Pending Queue */}
      <div className="space-y-4">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Yêu cầu đang chờ phê duyệt ({pendingUsers.length})
        </h3>

        {pendingUsers.length === 0 ? (
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center">
            <UserCheck className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
            <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Không còn tài khoản nào đang chờ duyệt
            </h4>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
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
                  className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                >
                  <div className="space-y-3 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <h4 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
                        {u.fullName}
                      </h4>
                      {match.matched ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Khớp dữ liệu hộ khẩu
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Cần kiểm tra đối chiếu
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 text-sm">
                      <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Mã hộ khai báo</p>
                        <p className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                          {u.householdCode}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Số CCCD</p>
                        <p className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                          {u.cccd}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Email / SĐT</p>
                        <p className="text-slate-700 dark:text-slate-300 truncate">
                          {u.email} · {u.phone}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Số nhà & Ngày gửi</p>
                        <p className="text-slate-700 dark:text-slate-300 truncate tabular-nums">
                          {u.houseNumber} · {formatDateTimeVN(u.createdAt)}
                        </p>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2">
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
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors whitespace-nowrap disabled:opacity-60"
                    >
                      <UserX className="w-4 h-4" />
                      Từ chối
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleApprove(u)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap disabled:opacity-60"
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

      {/* Processed Accounts Audit Table */}
      <div className="space-y-3">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Lịch sử xét duyệt tài khoản ({processedUsers.length})
        </h3>
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
          {processedUsers.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Chưa có tài khoản cư dân nào được xét duyệt.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4">Họ tên</th>
                    <th className="py-3 px-4">Mã hộ</th>
                    <th className="py-3 px-4">Số CCCD</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {processedUsers.map((u) => (
                    <tr key={u.id}>
                      <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">
                        {u.fullName}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {u.householdCode}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        {u.cccd}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{u.email}</td>
                      <td className="py-3 px-4">
                        {u.status === 'active' ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Đã kích hoạt
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                            <XCircle className="w-3.5 h-3.5" />
                            Đã từ chối {u.rejectionReason ? `(${u.rejectionReason})` : ''}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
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
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Lý do từ chối
            </label>
            <textarea
              required
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Ví dụ: Mã hộ khẩu chưa khớp với sổ quản lý Tổ dân phố 5 - Phường Thiên Hương..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setRejectingUser(null)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={processingId === rejectingUser?.id}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-60"
            >
              Xác nhận từ chối
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
