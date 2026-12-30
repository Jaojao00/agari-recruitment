"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  CalendarRange,
  TrendingUp,
  TrendingDown,
  Minus,
  Loader2,
  Download,
  ArrowRight,
  BarChart3,
  MapPin,
  Clock3,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type {
  ComparisonReport,
  ComparisonDeltaRow,
} from "@/lib/analytics/recruitment-comparison";

type PresetKey = "today_vs_yesterday" | "7d_vs_prev7d" | "month_vs_prev" | "custom";

function getVnDateStr(offsetDays = 0): string {
  const d = new Date(
    new Date().toLocaleString("en-US", { timeZone: "Asia/Ho_Chi_Minh" }),
  );
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function getMonthRange(monthOffset = 0): { from: string; to: string } {
  const d = new Date(
    new Date().toLocaleString("en-US", { timeZone: "Asia/Ho_Chi_Minh" }),
  );
  const target = new Date(d.getFullYear(), d.getMonth() + monthOffset, 1);
  const start = `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, "0")}-01`;
  const endObj =
    monthOffset === 0
      ? d
      : new Date(target.getFullYear(), target.getMonth() + 1, 0);
  const end = `${endObj.getFullYear()}-${String(endObj.getMonth() + 1).padStart(2, "0")}-${String(endObj.getDate()).padStart(2, "0")}`;
  return { from: start, to: end };
}

function formatViDate(ymd: string): string {
  if (!ymd || !ymd.includes("-")) return ymd;
  const [y, m, d] = ymd.split("-");
  return `${d}/${m}/${y}`;
}

function DeltaBadge({
  valA,
  valB,
  suffix = "",
}: {
  valA: number;
  valB: number;
  suffix?: string;
}) {
  const diff = Math.round((valA - valB) * 10) / 10;
  const pct =
    valB > 0
      ? Math.round(((valA - valB) / valB) * 100)
      : valA > 0
        ? 100
        : 0;

  if (diff > 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
        <TrendingUp size={12} /> +{diff}
        {suffix} {pct !== 0 ? `(+${pct}%)` : ""}
      </span>
    );
  }
  if (diff < 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-700">
        <TrendingDown size={12} /> {diff}
        {suffix} {pct !== 0 ? `(${pct}%)` : ""}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
      <Minus size={12} /> 0{suffix}
    </span>
  );
}

export default function RecruitmentDateComparison({
  mode = "full",
}: {
  mode?: "compact" | "full";
}) {
  const [preset, setPreset] = useState<PresetKey>("today_vs_yesterday");
  const [fromA, setFromA] = useState(() => getVnDateStr(0));
  const [toA, setToA] = useState(() => getVnDateStr(0));
  const [fromB, setFromB] = useState(() => getVnDateStr(-1));
  const [toB, setToB] = useState(() => getVnDateStr(-1));
  const [location, setLocation] = useState("ALL");
  const [report, setReport] = useState<ComparisonReport | null>(null);
  const [loading, setLoading] = useState(true);

  const applyPreset = (key: PresetKey) => {
    setPreset(key);
    if (key === "today_vs_yesterday") {
      const today = getVnDateStr(0);
      const yest = getVnDateStr(-1);
      setFromA(today);
      setToA(today);
      setFromB(yest);
      setToB(yest);
    } else if (key === "7d_vs_prev7d") {
      setFromA(getVnDateStr(-6));
      setToA(getVnDateStr(0));
      setFromB(getVnDateStr(-13));
      setToB(getVnDateStr(-7));
    } else if (key === "month_vs_prev") {
      const cur = getMonthRange(0);
      const prev = getMonthRange(-1);
      setFromA(cur.from);
      setToA(cur.to);
      setFromB(prev.from);
      setToB(prev.to);
    }
  };

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        fromA,
        toA,
        fromB,
        toB,
        location,
        days: "14",
      });
      const res = await fetch(`/api/admin/reports/comparison?${qs.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json: ComparisonReport = await res.json();
        setReport(json);
      }
    } finally {
      setLoading(false);
    }
  }, [fromA, toA, fromB, toB, location]);

  useEffect(() => {
    void fetchReport();
  }, [fetchReport]);

  const labelA =
    fromA === toA ? formatViDate(fromA) : `${formatViDate(fromA)} – ${formatViDate(toA)}`;
  const labelB =
    fromB === toB ? formatViDate(fromB) : `${formatViDate(fromB)} – ${formatViDate(toB)}`;

  const maxTrend = Math.max(
    1,
    ...(report?.dailyTrend.map((d) => d.total) || [1]),
  );

  const handleExportComparison = () => {
    const qs = new URLSearchParams({ fromA, toA, fromB, toB, location });
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = `/api/admin/export/comparison?${qs.toString()}`;
  };

  const renderDeltaTable = (
    title: string,
    icon: React.ReactNode,
    rows: ComparisonDeltaRow[],
  ) => (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center gap-2 font-bold text-sm text-slate-800">
        {icon}
        {title}
      </div>
      {rows.length === 0 ? (
        <p className="p-4 text-xs text-slate-400">
          Không có dữ liệu trong 2 khoảng thời gian đã chọn.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b bg-slate-50/50 text-slate-500">
                <th className="text-left px-3 py-2 font-semibold">Danh mục</th>
                <th className="text-right px-3 py-2 font-semibold">Kỳ A</th>
                <th className="text-right px-3 py-2 font-semibold">Kỳ B</th>
                <th className="text-right px-3 py-2 font-semibold">Chênh lệch</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.slice(0, 10).map((r) => (
                <tr key={r.name} className="hover:bg-amber-50/60">
                  <td className="px-3 py-2 font-medium text-slate-800 max-w-[240px] truncate" title={r.name}>
                    {r.name}
                  </td>
                  <td className="px-3 py-2 text-right font-bold text-slate-900">
                    {r.countA}
                  </td>
                  <td className="px-3 py-2 text-right text-slate-600">
                    {r.countB}
                  </td>
                  <td className="px-3 py-2 text-right font-bold">
                    <span
                      className={
                        r.diff > 0
                          ? "text-emerald-700"
                          : r.diff < 0
                            ? "text-red-600"
                            : "text-slate-400"
                      }
                    >
                      {r.diff > 0 ? `+${r.diff}` : r.diff}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-50 text-[#D90000] flex items-center justify-center shrink-0">
            <CalendarRange size={20} />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900">
              Báo cáo So sánh Tuyển dụng theo Ngày
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              So sánh số lượng hồ sơ, tiến độ xử lý & tỷ lệ Đạt/Nhận việc giữa 2 ngày hoặc 2 giai đoạn
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: "today_vs_yesterday", label: "Hôm nay vs Hôm qua" },
              { key: "7d_vs_prev7d", label: "7 ngày qua vs 7 ngày trước" },
              { key: "month_vs_prev", label: "Tháng này vs Tháng trước" },
              ...(mode === "full"
                ? [{ key: "custom" as PresetKey, label: "Chọn ngày tùy ý" }]
                : []),
            ] as { key: PresetKey; label: string }[]
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => applyPreset(item.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                preset === item.key
                  ? "bg-[#D90000] text-white shadow-xs"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {item.label}
            </button>
          ))}

          {mode === "compact" ? (
            <Link href="/admin/reports">
              <Button variant="outline" size="sm" className="h-8 text-xs font-bold gap-1">
                Xem chi tiết <ArrowRight size={13} />
              </Button>
            </Link>
          ) : (
            <Button
              size="sm"
              onClick={handleExportComparison}
              className="h-8 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold gap-1.5"
            >
              <Download size={13} /> Xuất Excel So sánh
            </Button>
          )}
        </div>
      </div>

      {/* Custom Date Range + Location Filter (Full Mode) */}
      {mode === "full" && (
        <div className="grid gap-3 md:grid-cols-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
          <div className="space-y-1">
            <span className="font-bold text-red-700 block">
              📅 Kỳ A (Mốc chính):
            </span>
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={fromA}
                onChange={(e) => {
                  setPreset("custom");
                  setFromA(e.target.value);
                  if (e.target.value > toA) setToA(e.target.value);
                }}
                className="h-8 px-2 rounded border border-slate-300 bg-white w-full"
              />
              <span>→</span>
              <input
                type="date"
                value={toA}
                onChange={(e) => {
                  setPreset("custom");
                  setToA(e.target.value);
                }}
                className="h-8 px-2 rounded border border-slate-300 bg-white w-full"
              />
            </div>
          </div>

          <div className="space-y-1">
            <span className="font-bold text-slate-700 block">
              📅 Kỳ B (Đối chiếu):
            </span>
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={fromB}
                onChange={(e) => {
                  setPreset("custom");
                  setFromB(e.target.value);
                  if (e.target.value > toB) setToB(e.target.value);
                }}
                className="h-8 px-2 rounded border border-slate-300 bg-white w-full"
              />
              <span>→</span>
              <input
                type="date"
                value={toB}
                onChange={(e) => {
                  setPreset("custom");
                  setToB(e.target.value);
                }}
                className="h-8 px-2 rounded border border-slate-300 bg-white w-full"
              />
            </div>
          </div>

          <div className="space-y-1">
            <span className="font-bold text-slate-700 block">
              📍 Lọc theo Kho / Khu vực:
            </span>
            <select
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="h-8 px-2.5 rounded border border-slate-300 bg-white w-full font-medium"
            >
              <option value="ALL">Tất cả khu vực / kho</option>
              {(report?.availableLocations || []).map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {loading && !report ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-red-600" />
        </div>
      ) : report ? (
        <>
          {/* Period Labels */}
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="px-2.5 py-1 rounded-full bg-red-50 text-red-800 border border-red-200">
              Kỳ A: {labelA}
            </span>
            <span className="text-slate-400">so với</span>
            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
              Kỳ B: {labelB}
            </span>
          </div>

          {/* KPI Comparison Cards */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {[
              {
                title: "Tổng hồ sơ mới",
                valA: report.periodA.total,
                valB: report.periodB.total,
                bg: "bg-red-50/70 border-red-200",
              },
              {
                title: "Mới / Đã nhận",
                valA: report.periodA.newOrReceived,
                valB: report.periodB.newOrReceived,
                bg: "bg-blue-50/70 border-blue-200",
              },
              {
                title: "Đã liên hệ / PV",
                valA: report.periodA.contactedOrInterview,
                valB: report.periodB.contactedOrInterview,
                bg: "bg-amber-50/70 border-amber-200",
              },
              {
                title: "Đạt / Nhận việc",
                valA: report.periodA.passedOrHired,
                valB: report.periodB.passedOrHired,
                bg: "bg-emerald-50/70 border-emerald-200",
              },
              {
                title: "Tỷ lệ Đạt / Nhận việc",
                valA: report.periodA.conversionRate,
                valB: report.periodB.conversionRate,
                suffix: "%",
                bg: "bg-indigo-50/70 border-indigo-200",
              },
            ].map((card) => (
              <div
                key={card.title}
                className={`rounded-xl border p-3.5 space-y-1.5 ${card.bg}`}
              >
                <p className="text-[11px] font-bold uppercase text-slate-600">
                  {card.title}
                </p>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-2xl font-black text-slate-900">
                    {card.valA}
                    {card.suffix || ""}
                  </span>
                  <span className="text-xs text-slate-500">
                    Kỳ B: <strong>{card.valB}{card.suffix || ""}</strong>
                  </span>
                </div>
                <div>
                  <DeltaBadge
                    valA={card.valA}
                    valB={card.valB}
                    suffix={card.suffix}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* 14-day Daily Bar Chart */}
          <div className="rounded-xl border border-slate-200 p-3 sm:p-4 space-y-3 overflow-hidden">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                <BarChart3 size={16} className="text-[#D90000]" />
                Biểu đồ hồ sơ theo từng ngày (14 ngày gần nhất)
              </div>
              <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-red-600 inline-block" /> Tổng hồ sơ
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" /> Đạt / Nhận việc
                </span>
              </div>
            </div>

            <div className="overflow-x-auto pb-1">
              <div className="grid grid-cols-14 gap-1.5 sm:gap-2 items-end h-36 pt-4 min-w-[520px]">
              {report.dailyTrend.map((d) => {
                const hTotal = Math.max(4, Math.round((d.total / maxTrend) * 100));
                const hPass = d.total > 0 ? Math.round((d.passedOrHired / maxTrend) * 100) : 0;
                return (
                  <div
                    key={d.date}
                    title={`${formatViDate(d.date)}: ${d.total} hồ sơ (${d.passedOrHired} đạt/nhận việc)`}
                    className="flex flex-col items-center gap-1 h-full justify-end group"
                  >
                    <span className="text-[10px] font-bold text-slate-700">
                      {d.total > 0 ? d.total : ""}
                    </span>
                    <div className="w-full max-w-[26px] flex items-end justify-center gap-0.5 h-24 bg-slate-100/70 rounded-t px-0.5">
                      <div
                        className="w-full bg-red-600 group-hover:bg-red-700 rounded-t transition-all"
                        style={{ height: `${hTotal}%` }}
                      />
                      {hPass > 0 && (
                        <div
                          className="w-full bg-emerald-500 rounded-t transition-all"
                          style={{ height: `${hPass}%` }}
                        />
                      )}
                    </div>
                    <span className="text-[10px] font-medium text-slate-500">
                      {d.label}
                    </span>
                  </div>
                );
              })}
              </div>
            </div>
          </div>

          {/* Full Mode: Detailed Breakdown Tables */}
          {mode === "full" && (
            <div className="grid gap-4 lg:grid-cols-2">
              {renderDeltaTable(
                "So sánh theo Khu vực / Kho",
                <MapPin size={15} className="text-[#D90000]" />,
                report.locationComparison,
              )}
              {renderDeltaTable(
                "So sánh theo Ca làm việc",
                <Clock3 size={15} className="text-[#D90000]" />,
                report.shiftComparison,
              )}
            </div>
          )}
        </>
      ) : null}
    </section>
  );
}
