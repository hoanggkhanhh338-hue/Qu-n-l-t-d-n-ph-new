import React, { useMemo, useState } from 'react';
import { BarChart3, PieChart } from 'lucide-react';
import {
  FeeCampaign,
  Household,
  Member,
  MemberResidencyStatus,
  Transaction,
} from '@/src/types/models';
import { feeService } from '@/src/services/feeService';
import { formatVND } from '@/src/utils/formatters';

interface AdminAnalyticsChartsProps {
  households: Household[];
  members: Member[];
  campaigns: FeeCampaign[];
  transactions: Transaction[];
}

export const AdminAnalyticsCharts: React.FC<AdminAnalyticsChartsProps> = ({
  households,
  members,
  campaigns,
  transactions,
}) => {
  const [donutMode, setDonutMode] = useState<'residency' | 'vneid'>('residency');
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);
  const [hoveredSliceIdx, setHoveredSliceIdx] = useState<number | null>(null);

  // 1. Compute real per-campaign Collected vs Uncollected amounts
  const campaignBars = useMemo(() => {
    const memberCountByHh = new Map<string, number>();
    for (const m of members) {
      memberCountByHh.set(m.householdId, (memberCountByHh.get(m.householdId) || 0) + 1);
    }

    return campaigns.slice(0, 6).map((camp) => {
      const progress = feeService.getCampaignProgress(camp.id, households, transactions);
      let expectedAmount = 0;
      for (const hh of households) {
        if (camp.calculationType === 'per_household') {
          expectedAmount += camp.unitAmount;
        } else {
          const count = Math.max(memberCountByHh.get(hh.id) || 1, 1);
          expectedAmount += camp.unitAmount * count;
        }
      }
      const collected = progress.collectedAmount;
      const uncollected = Math.max(0, expectedAmount - collected);
      const rate =
        expectedAmount > 0 ? Math.min(100, Math.round((collected / expectedAmount) * 100)) : 0;

      return {
        id: camp.id,
        title: camp.title,
        shortTitle:
          camp.title.length > 12 ? `${camp.title.slice(0, 11).trim()}…` : camp.title,
        collected,
        uncollected,
        expectedAmount,
        paidCount: progress.paidCount,
        totalHouseholds: progress.totalHouseholds,
        rate,
      };
    });
  }, [campaigns, households, members, transactions]);

  const maxBarValue = useMemo(() => {
    let maxVal = 0;
    for (const bar of campaignBars) {
      maxVal = Math.max(maxVal, bar.collected, bar.uncollected, bar.expectedAmount);
    }
    return maxVal > 0 ? maxVal : 1;
  }, [campaignBars]);

  // 2. Compute real Residency & VNeID distribution for Donut Chart
  const donutData = useMemo(() => {
    const householdMap = new Map(households.map((h) => [h.id, h]));
    if (donutMode === 'residency') {
      let perm = 0;
      let temp = 0;
      let absent = 0;
      for (const m of members) {
        const hh = householdMap.get(m.householdId);
        const st: MemberResidencyStatus =
          m.residencyStatus ?? (hh?.residencyType === 'Tạm trú' ? 'Tạm trú' : 'Thường trú');
        if (st === 'Tạm trú') temp += 1;
        else if (st === 'Tạm vắng') absent += 1;
        else perm += 1;
      }
      return [
        { label: 'Thường trú', value: perm, color: '#B91C1C', dotClass: 'bg-[#B91C1C]' },
        { label: 'Tạm trú', value: temp, color: '#0D9488', dotClass: 'bg-[#0D9488]' },
        { label: 'Tạm vắng', value: absent, color: '#D97706', dotClass: 'bg-[#D97706]' },
      ];
    }

    let lv2 = 0;
    let lv1 = 0;
    let none = 0;
    for (const m of members) {
      if (m.vneidStatus === 'Đã định danh mức 2') lv2 += 1;
      else if (m.vneidStatus === 'Đã định danh mức 1') lv1 += 1;
      else none += 1;
    }
    return [
      { label: 'VNeID mức 2', value: lv2, color: '#10B981', dotClass: 'bg-[#10B981]' },
      { label: 'VNeID mức 1', value: lv1, color: '#D97706', dotClass: 'bg-[#D97706]' },
      { label: 'Chưa định danh', value: none, color: '#78716C', dotClass: 'bg-stone-500' },
    ];
  }, [donutMode, households, members]);

  const totalMembers = members.length;
  const donutSegments = useMemo(() => {
    const radius = 56;
    const circumference = 2 * Math.PI * radius;
    let offsetAcc = 0;
    return donutData.map((item) => {
      const ratio = totalMembers > 0 ? item.value / totalMembers : 0;
      const dash = ratio * circumference;
      const segment = {
        ...item,
        pct: totalMembers > 0 ? Math.round(ratio * 100) : 0,
        dash,
        offset: -offsetAcc,
        circumference,
      };
      offsetAcc += dash;
      return segment;
    });
  }, [donutData, totalMembers]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Chart 1: Fee Collection Progress Column Chart */}
      <div className="lg:col-span-7 rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 p-5 sm:p-6 shadow-sm dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] dark:shadow-xl dark:shadow-black/40 flex flex-col justify-between">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
          <div>
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#B91C1C] dark:text-amber-400" />
              <h3 className="text-sm font-semibold text-stone-900 dark:text-[#F8FAFC]">
                Tiến độ thu phí & Quỹ đóng góp theo đợt
              </h3>
            </div>
            <p className="text-xs text-stone-500 dark:text-[#94A3B8] mt-0.5">
              So sánh số tiền thực thu đã xác nhận và phần còn phải thu
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs text-stone-600 dark:text-[#94A3B8]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#B91C1C] dark:bg-red-500" />
              Đã thu
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-stone-200 dark:bg-[#1E293B]" />
              Chưa thu
            </span>
          </div>
        </div>

        {campaignBars.length === 0 ? (
          <div className="h-56 rounded-xl border border-dashed border-[#E7E5E4] dark:border-slate-800/90 flex flex-col items-center justify-center text-center p-6">
            <BarChart3 className="w-8 h-8 text-stone-300 dark:text-slate-700 mb-2" />
            <p className="text-sm font-medium text-stone-600 dark:text-slate-300">
              Chưa có dữ liệu đợt thu phí
            </p>
            <p className="text-xs text-stone-400 dark:text-[#64748B] mt-1">
              Biểu đồ tiến độ thu phí sẽ tự động cập nhật khi có khoản thu được phát hành.
            </p>
          </div>
        ) : (
          <div className="relative">
            {/* Hover tooltip */}
            {hoveredBarIdx !== null && campaignBars[hoveredBarIdx] && (
              <div className="mb-3 px-3.5 py-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#0D121C] border border-[#E7E5E4] dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="font-semibold text-stone-900 dark:text-[#F8FAFC] truncate max-w-[220px]">
                  {campaignBars[hoveredBarIdx].title}
                </span>
                <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
                  <span className="text-[#B91C1C] dark:text-amber-400 font-semibold">
                    Đã thu: {formatVND(campaignBars[hoveredBarIdx].collected)}
                  </span>
                  <span className="text-stone-500 dark:text-[#94A3B8]">
                    Còn lại: {formatVND(campaignBars[hoveredBarIdx].uncollected)}
                  </span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                    {campaignBars[hoveredBarIdx].paidCount}/
                    {campaignBars[hoveredBarIdx].totalHouseholds} hộ ({campaignBars[hoveredBarIdx].rate}%)
                  </span>
                </div>
              </div>
            )}

            <div className="w-full">
              <svg
                viewBox="0 0 560 210"
                className="w-full h-44 sm:h-52 overflow-visible"
                role="img"
                aria-label="Biểu đồ tiến độ thu phí theo đợt"
              >
                  {/* Horizontal Gridlines */}
                  {[0, 0.25, 0.5, 0.75, 1].map((step) => {
                    const y = 170 - step * 145;
                    const labelVal = Math.round((maxBarValue * step) / 1000);
                    return (
                      <g key={step}>
                        <line
                          x1="48"
                          y1={y}
                          x2="548"
                          y2={y}
                          stroke="currentColor"
                          className="text-stone-200/80 dark:text-[#1E293B]"
                          strokeDasharray={step === 0 ? undefined : '3 3'}
                        />
                        <text
                          x="42"
                          y={y + 3}
                          textAnchor="end"
                          className="fill-stone-400 dark:fill-[#64748B] text-[10px] font-mono tabular-nums"
                        >
                          {labelVal > 0 ? `${labelVal}k` : '0'}
                        </text>
                      </g>
                    );
                  })}

                  {/* Grouped Bars */}
                  {campaignBars.map((bar, idx) => {
                    const slotWidth = 500 / campaignBars.length;
                    const centerX = 48 + slotWidth * idx + slotWidth / 2;
                    const barW = Math.min(26, slotWidth * 0.28);
                    const collectedH = Math.max(
                      bar.collected > 0 ? 4 : 0,
                      (bar.collected / maxBarValue) * 145
                    );
                    const uncollectedH = Math.max(
                      bar.uncollected > 0 ? 4 : 0,
                      (bar.uncollected / maxBarValue) * 145
                    );
                    const isHovered = hoveredBarIdx === idx;

                    return (
                      <g
                        key={bar.id}
                        onMouseEnter={() => setHoveredBarIdx(idx)}
                        onMouseLeave={() => setHoveredBarIdx(null)}
                        onClick={() =>
                          setHoveredBarIdx((prev) => (prev === idx ? null : idx))
                        }
                        className="cursor-pointer"
                      >
                        {isHovered && (
                          <rect
                            x={centerX - slotWidth * 0.42}
                            y={18}
                            width={slotWidth * 0.84}
                            height={158}
                            rx="8"
                            className="fill-stone-100/80 dark:fill-[#1E293B]/60"
                          />
                        )}
                        {/* Collected Bar */}
                        <rect
                          x={centerX - barW - 2}
                          y={170 - collectedH}
                          width={barW}
                          height={collectedH}
                          rx="4"
                          className={`transition-all duration-200 ${
                            isHovered
                              ? 'fill-[#991B1B] dark:fill-red-400'
                              : 'fill-[#B91C1C] dark:fill-red-500'
                          }`}
                        />
                        {/* Uncollected Bar */}
                        <rect
                          x={centerX + 2}
                          y={170 - uncollectedH}
                          width={barW}
                          height={uncollectedH}
                          rx="4"
                          className={`transition-all duration-200 ${
                            isHovered
                              ? 'fill-stone-300 dark:fill-slate-600'
                              : 'fill-stone-200 dark:fill-[#1E293B]'
                          }`}
                        />
                        <text
                          x={centerX}
                          y={192}
                          textAnchor="middle"
                          className="fill-stone-500 dark:fill-[#94A3B8] text-[10px]"
                        >
                          {bar.shortTitle}
                        </text>
                      </g>
                    );
                  })}
              </svg>
            </div>
          </div>
        )}
      </div>

      {/* Chart 2: Residency & VNeID Donut Chart */}
      <div className="lg:col-span-5 rounded-[14px] bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 p-5 sm:p-6 shadow-sm dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] dark:shadow-xl dark:shadow-black/40 flex flex-col justify-between">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <PieChart className="w-4 h-4 text-[#D97706] dark:text-amber-400" />
            <h3 className="text-sm font-semibold text-stone-900 dark:text-[#F8FAFC]">
              Cơ cấu dân cư & VNeID
            </h3>
          </div>

          <div className="inline-flex p-0.5 rounded-lg bg-stone-100 dark:bg-[#0D121C] border border-[#E7E5E4] dark:border-slate-800/80">
            <button
              type="button"
              onClick={() => setDonutMode('residency')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                donutMode === 'residency'
                  ? 'bg-white dark:bg-[#131926] text-[#991B1B] dark:text-amber-400 shadow-xs'
                  : 'text-stone-500 dark:text-[#94A3B8] hover:text-stone-900 dark:hover:text-[#F8FAFC]'
              }`}
            >
              Cư trú
            </button>
            <button
              type="button"
              onClick={() => setDonutMode('vneid')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                donutMode === 'vneid'
                  ? 'bg-white dark:bg-[#131926] text-[#991B1B] dark:text-amber-400 shadow-xs'
                  : 'text-stone-500 dark:text-[#94A3B8] hover:text-stone-900 dark:hover:text-[#F8FAFC]'
              }`}
            >
              VNeID
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-6 my-auto">
          <div className="relative w-40 h-40 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 144 144" className="w-full h-full -rotate-90">
              <circle
                cx="72"
                cy="72"
                r="56"
                fill="none"
                strokeWidth="18"
                className="stroke-stone-100 dark:stroke-[#1E293B]"
              />
              {totalMembers > 0 &&
                donutSegments.map((seg, idx) => (
                  <circle
                    key={seg.label}
                    cx="72"
                    cy="72"
                    r="56"
                    fill="none"
                    stroke={seg.color}
                    strokeWidth={hoveredSliceIdx === idx ? 21 : 18}
                    strokeDasharray={`${seg.dash} ${seg.circumference}`}
                    strokeDashoffset={seg.offset}
                    className="transition-all duration-200 cursor-pointer"
                    onMouseEnter={() => setHoveredSliceIdx(idx)}
                    onMouseLeave={() => setHoveredSliceIdx(null)}
                    onClick={() =>
                      setHoveredSliceIdx((prev) => (prev === idx ? null : idx))
                    }
                  />
                ))}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
              <span className="text-2xl font-bold font-mono text-stone-900 dark:text-[#F8FAFC] tabular-nums">
                {hoveredSliceIdx !== null && donutSegments[hoveredSliceIdx]
                  ? donutSegments[hoveredSliceIdx].value
                  : totalMembers}
              </span>
              <span className="text-[11px] text-stone-500 dark:text-[#94A3B8]">
                {hoveredSliceIdx !== null && donutSegments[hoveredSliceIdx]
                  ? `${donutSegments[hoveredSliceIdx].pct}%`
                  : 'Nhân khẩu'}
              </span>
            </div>
          </div>

          <div className="flex-1 w-full space-y-2.5">
            {donutSegments.map((seg, idx) => (
              <div
                key={seg.label}
                onMouseEnter={() => setHoveredSliceIdx(idx)}
                onMouseLeave={() => setHoveredSliceIdx(null)}
                onClick={() =>
                  setHoveredSliceIdx((prev) => (prev === idx ? null : idx))
                }
                className={`flex items-center justify-between gap-2 px-3 py-2 min-h-[42px] rounded-xl border transition-colors cursor-pointer ${
                  hoveredSliceIdx === idx
                    ? 'bg-[#F8F7F4] dark:bg-[#0D121C] border-[#E7E5E4] dark:border-slate-800/80'
                    : 'border-transparent hover:bg-[#F8F7F4]/70 dark:hover:bg-[#0D121C]/70'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${seg.dotClass}`} />
                  <span className="text-xs font-medium text-stone-700 dark:text-slate-300 truncate">
                    {seg.label}
                  </span>
                </div>
                <div className="flex items-center gap-2 font-mono text-xs tabular-nums shrink-0">
                  <span className="font-semibold text-stone-900 dark:text-[#F8FAFC]">
                    {seg.value}
                  </span>
                  <span className="text-stone-400 dark:text-[#64748B] w-9 text-right">
                    {seg.pct}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
