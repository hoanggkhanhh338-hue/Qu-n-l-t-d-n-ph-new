import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Edit3,
  Image as ImageIcon,
  MapPin,
  PhoneCall,
  Plus,
  Siren,
  Trash2,
} from 'lucide-react';
import {
  EmergencyAlert,
  EmergencyStatus,
  HotlineCategory,
  HotlineContact,
} from '@/src/types/models';
import { emergencyService } from '@/src/services/emergencyService';
import { formatDateTimeVN } from '@/src/utils/formatters';
import { ImageLightbox, Modal } from '@/src/components/ui/Modal';
import { EmergencyStatusTag } from '@/src/components/ui/StatusIndicator';

interface AdminEmergencyViewProps {
  alerts: EmergencyAlert[];
  hotlines: HotlineContact[];
  onToast: (type: 'success' | 'error', message: string) => void;
}

const HOTLINE_CATEGORIES: HotlineCategory[] = [
  'Ban quản lý',
  'Công an',
  'Y tế',
  'PCCC',
  'Điện / Nước',
];

export const AdminEmergencyView: React.FC<AdminEmergencyViewProps> = ({
  alerts,
  hotlines,
  onToast,
}) => {
  const [subTab, setSubTab] = useState<'alerts' | 'hotlines'>('alerts');
  const [statusFilter, setStatusFilter] = useState<'all' | EmergencyStatus>('all');
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  // Alert action modal
  const [editingAlert, setEditingAlert] = useState<EmergencyAlert | null>(null);
  const [alertStatus, setAlertStatus] = useState<EmergencyStatus>('coordinating');
  const [alertNote, setAlertNote] = useState('');
  const [savingAlert, setSavingAlert] = useState(false);

  // Hotline CRUD modal
  const [hotlineModalOpen, setHotlineModalOpen] = useState(false);
  const [editingHotline, setEditingHotline] = useState<HotlineContact | null>(null);
  const [hlName, setHlName] = useState('');
  const [hlRole, setHlRole] = useState('');
  const [hlPhone, setHlPhone] = useState('');
  const [hlCategory, setHlCategory] = useState<HotlineCategory>('Ban quản lý');
  const [hlNote, setHlNote] = useState('');
  const [hlPriority, setHlPriority] = useState('1');
  const [savingHotline, setSavingHotline] = useState(false);

  const filteredAlerts = useMemo(() => {
    return alerts.filter((a) => statusFilter === 'all' || a.status === statusFilter);
  }, [alerts, statusFilter]);

  const activeCount = useMemo(
    () => alerts.filter((a) => a.status === 'active').length,
    [alerts]
  );

  const openAlertModal = (alert: EmergencyAlert) => {
    setEditingAlert(alert);
    setAlertStatus(alert.status === 'active' ? 'coordinating' : alert.status);
    setAlertNote(alert.adminNote || '');
  };

  const handleSaveAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAlert) return;
    setSavingAlert(true);
    try {
      await emergencyService.updateEmergencyStatus(
        editingAlert.id,
        alertStatus,
        alertNote
      );
      setEditingAlert(null);
      onToast('success', 'Đã cập nhật trạng thái điều phối sự cố SOS.');
    } catch {
      onToast('error', 'Không thể cập nhật trạng thái sự cố SOS.');
    } finally {
      setSavingAlert(false);
    }
  };

  const openCreateHotline = () => {
    setEditingHotline(null);
    setHlName('');
    setHlRole('');
    setHlPhone('');
    setHlCategory('Ban quản lý');
    setHlNote('');
    setHlPriority(String(hotlines.length + 1));
    setHotlineModalOpen(true);
  };

  const openEditHotline = (item: HotlineContact) => {
    setEditingHotline(item);
    setHlName(item.name);
    setHlRole(item.role);
    setHlPhone(item.phone);
    setHlCategory(item.category);
    setHlNote(item.note || '');
    setHlPriority(String(item.priority ?? 1));
    setHotlineModalOpen(true);
  };

  const handleSaveHotline = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingHotline(true);
    try {
      const priorityNum = Math.max(1, Number(hlPriority) || 1);
      if (editingHotline) {
        await emergencyService.updateHotline(editingHotline.id, {
          name: hlName,
          role: hlRole,
          phone: hlPhone,
          category: hlCategory,
          note: hlNote,
          priority: priorityNum,
        });
        onToast('success', 'Đã cập nhật thông tin đường dây nóng.');
      } else {
        await emergencyService.createHotline({
          name: hlName,
          role: hlRole,
          phone: hlPhone,
          category: hlCategory,
          note: hlNote,
          priority: priorityNum,
        });
        onToast('success', 'Đã thêm đầu mối đường dây nóng mới.');
      }
      setHotlineModalOpen(false);
    } catch {
      onToast('error', 'Không thể lưu thông tin đường dây nóng.');
    } finally {
      setSavingHotline(false);
    }
  };

  const handleDeleteHotline = async (item: HotlineContact) => {
    try {
      await emergencyService.deleteHotline(item.id);
      onToast('success', `Đã xóa đường dây nóng ${item.name}.`);
    } catch {
      onToast('error', 'Không thể xóa đường dây nóng.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-stone-900 dark:text-[#F8FAFC]">
            Điều hành Khẩn cấp SOS & Hotline
          </h2>
          <p className="mt-1 text-sm text-stone-500 dark:text-[#94A3B8]">
            Tiếp nhận tín hiệu báo động tức thì từ cư dân và quản lý danh bạ đường dây nóng 24/7 của Tổ dân phố 5.
          </p>
        </div>

        {subTab === 'hotlines' && (
          <button
            type="button"
            onClick={openCreateHotline}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#EF4444] dark:shadow-lg dark:shadow-red-950/50 text-white shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Thêm đường dây nóng
          </button>
        )}
      </div>

      {/* Sub-navigation Tabs */}
      <div className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto p-1 rounded-xl bg-stone-200/70 dark:bg-[#0D121C] border border-transparent dark:border-slate-800/80">
        <button
          type="button"
          onClick={() => setSubTab('alerts')}
          className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 min-h-[42px] rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
            subTab === 'alerts'
              ? 'bg-white dark:bg-[#131926] text-[#991B1B] dark:text-amber-400 shadow-xs'
              : 'text-stone-600 dark:text-[#94A3B8] hover:text-stone-900 dark:hover:text-[#F8FAFC]'
          }`}
        >
          <Siren className="w-4 h-4 text-[#DC2626] dark:text-red-400 shrink-0" />
          <span className="truncate">Tín hiệu SOS ({alerts.length})</span>
          {activeCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-[#DC2626] text-white shrink-0">
              {activeCount}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('hotlines')}
          className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 min-h-[42px] rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
            subTab === 'hotlines'
              ? 'bg-white dark:bg-[#131926] text-[#991B1B] dark:text-amber-400 shadow-xs'
              : 'text-stone-600 dark:text-[#94A3B8] hover:text-stone-900 dark:hover:text-[#F8FAFC]'
          }`}
        >
          <PhoneCall className="w-4 h-4 text-[#D97706] dark:text-amber-400 shrink-0" />
          <span className="truncate">Đường dây nóng ({hotlines.length})</span>
        </button>
      </div>

      {subTab === 'alerts' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: `Tất cả (${alerts.length})` },
                { id: 'active', label: 'Đang báo động' },
                { id: 'coordinating', label: 'Đang điều phối' },
                { id: 'resolved', label: 'Đã khắc phục' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  statusFilter === opt.id
                    ? 'bg-[#B91C1C] dark:bg-[#DC2626] text-white shadow-xs dark:shadow-red-950/50'
                    : 'bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 text-stone-600 dark:text-slate-300 hover:bg-[#F8F7F4] dark:hover:bg-slate-800/70'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {filteredAlerts.length === 0 ? (
            <div className="rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 shadow-sm dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] dark:shadow-xl dark:shadow-black/40 p-12 text-center space-y-2">
              <Siren className="w-10 h-10 text-stone-400 dark:text-[#64748B] mx-auto" />
              <h3 className="text-base font-semibold text-stone-900 dark:text-[#F8FAFC]">
                Không có tín hiệu khẩn cấp SOS nào
              </h3>
              <p className="text-sm text-stone-500 dark:text-[#94A3B8]">
                Khi cư dân phát tín hiệu SOS, thông tin và vị trí hộ gia đình sẽ xuất hiện ngay lập tức tại đây.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredAlerts.map((alert) => {
                const isActive = alert.status === 'active';
                return (
                  <article
                    key={alert.id}
                    className={`rounded-[14px] p-5 sm:p-6 shadow-sm dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] dark:shadow-xl dark:shadow-black/40 border space-y-4 ${
                      isActive
                        ? 'bg-rose-50/70 dark:bg-red-500/10 border-[#DC2626]/60 dark:border-red-500/40'
                        : 'bg-white dark:bg-[#131926] border-[#E7E5E4] dark:border-slate-800/90'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-[#DC2626] dark:bg-red-500/15 dark:text-red-400 border border-transparent dark:border-red-500/30">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            {alert.category}
                          </span>
                          <span className="text-xs font-mono text-stone-500 dark:text-[#64748B] tabular-nums">
                            {formatDateTimeVN(alert.createdAt)}
                          </span>
                        </div>

                        <h3 className="text-base sm:text-lg font-bold text-stone-900 dark:text-[#F8FAFC]">
                          {alert.residentName} · Hộ {alert.householdCode}
                        </h3>

                        <div className="flex flex-wrap items-center gap-4 text-xs text-stone-600 dark:text-slate-300">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-stone-400 dark:text-[#64748B]" />
                            {alert.address}
                          </span>
                          {alert.phone && (
                            <a
                              href={`tel:${alert.phone}`}
                              className="inline-flex items-center gap-1 font-mono font-semibold text-[#B91C1C] dark:text-amber-400 hover:underline"
                            >
                              <PhoneCall className="w-3.5 h-3.5" />
                              {alert.phone}
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <EmergencyStatusTag status={alert.status} />
                        <button
                          type="button"
                          onClick={() => openAlertModal(alert)}
                          className="px-3.5 min-h-[40px] rounded-xl text-xs font-semibold bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#EF4444] dark:shadow-lg dark:shadow-red-950/50 text-white cursor-pointer"
                        >
                          Điều phối & Cập nhật
                        </button>
                      </div>
                    </div>

                    <p className="text-sm text-stone-700 dark:text-slate-300 whitespace-pre-line">
                      {alert.description}
                    </p>

                    {alert.attachmentUrl && (
                      <button
                        type="button"
                        onClick={() => setLightboxImage(alert.attachmentUrl!)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B91C1C] dark:text-amber-400 hover:underline cursor-pointer"
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        Xem ảnh hiện trường cư dân gửi
                      </button>
                    )}

                    {alert.adminNote && (
                      <div className="rounded-xl bg-[#F8F7F4] dark:bg-[#0D121C] border border-[#E7E5E4] dark:border-slate-800/80 p-3 text-xs text-stone-700 dark:text-slate-300">
                        <span className="font-semibold text-stone-900 dark:text-[#F8FAFC]">
                          Ghi chú điều hành:
                        </span>{' '}
                        {alert.adminNote}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 shadow-sm dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] dark:shadow-xl dark:shadow-black/40 overflow-hidden">
          {hotlines.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <PhoneCall className="w-10 h-10 text-stone-400 dark:text-[#64748B] mx-auto" />
              <h3 className="text-base font-semibold text-stone-900 dark:text-[#F8FAFC]">
                Chưa có số đường dây nóng nào
              </h3>
              <p className="text-sm text-stone-500 dark:text-[#94A3B8] max-w-md mx-auto">
                Thêm các số điện thoại Tổ trưởng, Công an khu vực, PCCC 114, Y tế và Điện lực để cư dân gọi nhanh khi cần.
              </p>
              <button
                type="button"
                onClick={openCreateHotline}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#EF4444] dark:shadow-lg dark:shadow-red-950/50 text-white cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Thêm đường dây nóng đầu tiên
              </button>
            </div>
          ) : (
            <>
              {/* Mobile Stacked Hotline Cards */}
              <div className="md:hidden divide-y divide-stone-100 dark:divide-slate-800/80">
                {hotlines.map((hl) => (
                  <div key={hl.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] font-semibold text-stone-400 dark:text-[#64748B] tabular-nums">
                            #{hl.priority}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 dark:bg-amber-500/15 text-[#B45309] dark:text-amber-400 border border-transparent dark:border-amber-500/30">
                            {hl.category}
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-semibold text-stone-900 dark:text-[#F8FAFC]">
                          {hl.name}
                        </p>
                        <p className="text-xs text-stone-500 dark:text-[#94A3B8]">
                          {hl.role}
                        </p>
                      </div>
                      <a
                        href={`tel:${hl.phone.replace(/\s+/g, '')}`}
                        className="inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-xl bg-rose-50 dark:bg-red-500/15 text-[#DC2626] dark:text-red-400 border border-transparent dark:border-red-500/30 font-mono text-xs font-bold tabular-nums shrink-0"
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                        {hl.phone}
                      </a>
                    </div>

                    {hl.note && (
                      <p className="text-xs text-stone-500 dark:text-[#94A3B8]">
                        {hl.note}
                      </p>
                    )}

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => openEditHotline(hl)}
                        className="inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-xl text-xs font-medium border border-[#E7E5E4] dark:border-slate-700/80 text-stone-700 dark:text-[#F8FAFC] hover:bg-red-50 hover:text-[#B91C1C] dark:hover:bg-slate-800/70 dark:hover:text-amber-400 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteHotline(hl)}
                        className="inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-xl text-xs font-medium border border-rose-200 dark:border-red-500/30 text-[#DC2626] dark:text-red-400 hover:bg-rose-50 dark:hover:bg-red-500/15 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Xóa
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E7E5E4] dark:border-slate-800/90 bg-[#F8F7F4] dark:bg-[#0D121C] text-xs font-medium text-stone-500 dark:text-[#94A3B8]">
                      <th className="py-3 px-4">Thứ tự</th>
                      <th className="py-3 px-4">Đơn vị / Đầu mối</th>
                      <th className="py-3 px-4">Nhóm</th>
                      <th className="py-3 px-4">Số điện thoại</th>
                      <th className="py-3 px-4">Ghi chú</th>
                      <th className="py-3 px-4 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 dark:divide-slate-800/80 text-sm">
                    {hotlines.map((hl) => (
                      <tr
                        key={hl.id}
                        className="hover:bg-[#F8F7F4] dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <td className="py-3 px-4 font-mono text-xs text-stone-500 dark:text-[#64748B] tabular-nums">
                          #{hl.priority}
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-semibold text-stone-900 dark:text-[#F8FAFC]">
                            {hl.name}
                          </p>
                          <p className="text-xs text-stone-500 dark:text-[#94A3B8]">
                            {hl.role}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-xs font-medium text-stone-700 dark:text-slate-300">
                          {hl.category}
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-[#DC2626] dark:text-red-400 tabular-nums whitespace-nowrap">
                          {hl.phone}
                        </td>
                        <td className="py-3 px-4 text-xs text-stone-500 dark:text-[#94A3B8] max-w-xs truncate">
                          {hl.note || '—'}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditHotline(hl)}
                              className="p-1.5 rounded-lg text-stone-500 dark:text-[#94A3B8] hover:text-[#B91C1C] hover:bg-red-50 dark:hover:text-amber-400 dark:hover:bg-slate-800/70 cursor-pointer"
                              title="Sửa"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteHotline(hl)}
                              className="p-1.5 rounded-lg text-stone-500 dark:text-[#94A3B8] hover:text-[#DC2626] hover:bg-rose-50 dark:hover:text-red-400 dark:hover:bg-red-500/15 cursor-pointer"
                              title="Xóa"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* Alert Update Modal */}
      <Modal
        open={Boolean(editingAlert)}
        onClose={() => setEditingAlert(null)}
        title={`Điều phối sự cố · Hộ ${editingAlert?.householdCode || ''}`}
        subtitle={editingAlert?.category}
      >
        <form onSubmit={handleSaveAlert} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
              Trạng thái xử lý
            </label>
            <select
              value={alertStatus}
              onChange={(e) => setAlertStatus(e.target.value as EmergencyStatus)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
            >
              <option value="active">Đang báo động khẩn cấp</option>
              <option value="coordinating">Đang điều phối lực lượng xử lý</option>
              <option value="resolved">Đã khắc phục an toàn</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1.5">
              Ghi chú điều phối gửi cư dân
            </label>
            <textarea
              rows={3}
              value={alertNote}
              onChange={(e) => setAlertNote(e.target.value)}
              placeholder="Ví dụ: Tổ bảo vệ dân phố và Công an phường đang có mặt tại hiện trường..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setEditingAlert(null)}
              className="px-4 py-2 rounded-xl text-sm font-medium text-stone-700 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800/70 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={savingAlert}
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#EF4444] dark:shadow-lg dark:shadow-red-950/50 text-white disabled:opacity-60 cursor-pointer"
            >
              {savingAlert ? 'Đang lưu...' : 'Lưu cập nhật'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Hotline CRUD Modal */}
      <Modal
        open={hotlineModalOpen}
        onClose={() => setHotlineModalOpen(false)}
        title={editingHotline ? 'Sửa đường dây nóng' : 'Thêm đường dây nóng mới'}
        subtitle="Số điện thoại hiển thị trực tiếp cho cư dân bấm gọi nhanh khi có sự cố."
      >
        <form onSubmit={handleSaveHotline} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1">
                Tên đầu mối / Đơn vị
              </label>
              <input
                type="text"
                required
                value={hlName}
                onChange={(e) => setHlName(e.target.value)}
                placeholder="Ví dụ: Công an Phường Thiên Hương"
                className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1">
                Chức vụ / Vai trò
              </label>
              <input
                type="text"
                required
                value={hlRole}
                onChange={(e) => setHlRole(e.target.value)}
                placeholder="Ví dụ: Trực ban 24/7"
                className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1">
                Số điện thoại
              </label>
              <input
                type="tel"
                required
                value={hlPhone}
                onChange={(e) => setHlPhone(e.target.value)}
                placeholder="Ví dụ: 114 hoặc 09xxxxxxxx"
                className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1">
                Thứ tự ưu tiên
              </label>
              <input
                type="number"
                min={1}
                required
                value={hlPriority}
                onChange={(e) => setHlPriority(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1">
              Phân nhóm
            </label>
            <select
              value={hlCategory}
              onChange={(e) => setHlCategory(e.target.value as HotlineCategory)}
              className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
            >
              {HOTLINE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-slate-300 mb-1">
              Ghi chú (tùy chọn)
            </label>
            <input
              type="text"
              value={hlNote}
              onChange={(e) => setHlNote(e.target.value)}
              placeholder="Ví dụ: Tiếp nhận tin báo an ninh trật tự..."
              className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#0D121C] border border-stone-300 dark:border-slate-700/80 text-sm text-stone-900 dark:text-[#F8FAFC] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setHotlineModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-medium text-stone-700 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800/70 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={savingHotline}
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#EF4444] dark:shadow-lg dark:shadow-red-950/50 text-white disabled:opacity-60 cursor-pointer"
            >
              {savingHotline ? 'Đang lưu...' : 'Lưu đường dây nóng'}
            </button>
          </div>
        </form>
      </Modal>

      <ImageLightbox
        imageUrl={lightboxImage}
        title="Ảnh hiện trường SOS"
        onClose={() => setLightboxImage(null)}
      />
    </div>
  );
};
