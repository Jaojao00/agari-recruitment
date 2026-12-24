"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Gift,
  Users,
  CheckCircle2,
  Coins,
  Clock,
  ArrowRight,
  Download,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ReferralAnalyticsReport } from "@/lib/analytics/referral-report";

function formatVnd(amount: number): string {
  return `${amount.toLocaleString("vi-VN")}đ`;
}

export default function ReferralAnalyticsSection({
  mode = "full",
}: {
  mode?: "compact" | "full";
}) {
  const [hub, setHub] = useState("ALL");
  const [report, setReport] = useState<ReferralAnalyticsReport | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ hub });
      const res = await fetch(`/api/admin/reports/referrals?${qs.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json: ReferralAnalyticsReport = await res.json();
        setReport(json);
      }
    } finally {
      setLoading(false);
    }
  }, [hub]);

  useEffect(() => {
    void fetchReport();
  }, [fetchReport]);

  const handleExport = () => {
    const qs = new URLSearchParams({ hub });
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = `/api/admin/export/referrals?${qs.toString()}`;
  };

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
            <Gift size={20} />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900">
              Thống kê & Đối soát Giới thiệu Nhân sự (Referral)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Minh bạch theo Dấu thời gian gửi Form • 1–2 bạn đầu: 10.000đ/bạn • Từ bạn thứ 3: 20.000đ/bạn (đủ 03 ca hợp lệ)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {mode === "full" && (
            <select
              value={hub}
              onChange={(e) => setHub(e.target.value)}
              className="h-8 px-2.5 rounded-lg border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-700"
            >
              <option value="ALL">Tất cả Kho / Hub</option>
              {(report?.availableHubs || []).map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
          )}

          <Link href="/admin/referrals">
            <Button variant="outline" size="sm" className="h-8 text-xs font-bold gap-1">
              Quản lý & Chốt ca <ArrowRight size={13} />
            </Button>
          </Link>

          {mode === "compact" ? (
            <Link href="/admin/reports">
              <Button variant="outline" size="sm" className="h-8 text-xs font-bold gap-1 text-red-700 border-red-200 hover:bg-red-50">
                Báo cáo chi tiết <ArrowRight size={13} />
              </Button>
            </Link>
          ) : (
            <Button
              size="sm"
              onClick={handleExport}
              className="h-8 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold gap-1.5"
            >
              <Download size={13} /> Xuất Excel Giới thiệu
            </Button>
          )}
        </div>
      </div>

      {loading && !report ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-amber-600" />
        </div>
      ) : report ? (
        <>
          {/* 5 Transparent KPI Cards */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="rounded-xl border border-red-200 bg-red-50/60 p-3.5 space-y-1">
              <p className="text-[11px] font-bold uppercase text-slate-600 flex items-center gap-1">
                <Users size={12} className="text-red-700" /> Tổng lượt giới thiệu
              </p>
              <p className="text-2xl font-black text-slate-900">
                {report.totalReferrals}
              </p>
              <p className="text-[11px] text-slate-500">
                {report.byReferrer.length} người đang giới thiệu
              </p>
            </div>

            <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3.5 space-y-1">
              <p className="text-[11px] font-bold uppercase text-slate-600 flex items-center gap-1">
                <ShieldCheck size={12} className="text-blue-700" /> Đủ CCCD & VNeID M2
              </p>
              <p className="text-2xl font-black text-slate-900">
                {report.eligibleDocsCount}
              </p>
              <p className="text-[11px] text-slate-500">
                Đã chốt lịch: {report.scheduledCount}
              </p>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 space-y-1">
              <p className="text-[11px] font-bold uppercase text-slate-600 flex items-center gap-1">
                <CheckCircle2 size={12} className="text-emerald-700" /> Đạt đủ 03 ca hợp lệ
              </p>
              <p className="text-2xl font-black text-emerald-700">
                {report.qualifiedCount}
              </p>
              <p className="text-[11px] text-slate-500">
                Đủ điều kiện nhận thưởng
              </p>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 space-y-1">
              <p className="text-[11px] font-bold uppercase text-slate-600 flex items-center gap-1">
                <Coins size={12} className="text-amber-700" /> Thưởng đã chốt (Đủ 3 ca)
              </p>
              <p className="text-2xl font-black text-amber-900">
                {formatVnd(report.totalQualifiedReward)}
              </p>
              <p className="text-[11px] text-amber-800">
                Dự kiến tối đa: <strong>{formatVnd(report.totalProjectedReward)}</strong>
              </p>
            </div>

            <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3.5 space-y-1">
              <p className="text-[11px] font-bold uppercase text-slate-600 flex items-center gap-1">
                <Clock size={12} className="text-indigo-700" /> Chi trả lương Thứ 6
              </p>
              <p className="text-2xl font-black text-indigo-900">
                {formatVnd(report.paidReward)}
              </p>
              <p className="text-[11px] text-red-700 font-semibold">
                Còn phải trả: {formatVnd(report.unpaidReward)}
              </p>
            </div>
          </div>

          {/* Referrer Breakdown Table */}
          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-xs sm:text-sm font-bold text-slate-800">
                🏆 Bảng tổng hợp minh bạch theo từng Người giới thiệu
              </h3>
              <span className="text-[11px] text-slate-500">
                Hiển thị {mode === "compact" ? Math.min(5, report.byReferrer.length) : report.byReferrer.length} / {report.byReferrer.length} người
              </span>
            </div>

            {report.byReferrer.length === 0 ? (
              <p className="p-6 text-center text-xs text-slate-400">
                Chưa có dữ liệu giới thiệu.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b bg-slate-50/60 text-slate-500">
                      <th className="text-left px-3 py-2.5 font-semibold">Người giới thiệu</th>
                      <th className="text-left px-3 py-2.5 font-semibold">Kho / Hub</th>
                      <th className="text-right px-3 py-2.5 font-semibold">Tổng bạn GT</th>
                      <th className="text-right px-3 py-2.5 font-semibold">Đủ CCCD</th>
                      <th className="text-right px-3 py-2.5 font-semibold">Đủ 03 ca</th>
                      <th className="text-right px-3 py-2.5 font-semibold">Dự kiến tối đa</th>
                      <th className="text-right px-3 py-2.5 font-semibold">Thưởng đã chốt</th>
                      <th className="text-right px-3 py-2.5 font-semibold">Đã chi trả</th>
                      <th className="text-right px-3 py-2.5 font-semibold">Còn phải trả</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(mode === "compact"
                      ? report.byReferrer.slice(0, 5)
                      : report.byReferrer
                    ).map((ref) => (
                      <tr key={ref.referrerKey} className="hover:bg-amber-50/70">
                        <td className="px-3 py-2.5">
                          <div className="font-bold text-slate-900">{ref.referrerName}</div>
                          <div className="font-mono text-[11px] text-slate-500">{ref.referrerPhone}</div>
                        </td>
                        <td className="px-3 py-2.5 text-slate-600 max-w-[180px] truncate" title={ref.workHub}>
                          {ref.workHub}
                        </td>
                        <td className="px-3 py-2.5 text-right font-bold text-slate-900">
                          {ref.totalReferred}
                        </td>
                        <td className="px-3 py-2.5 text-right text-slate-700">
                          {ref.eligibleDocs}
                        </td>
                        <td className="px-3 py-2.5 text-right font-bold text-emerald-700">
                          {ref.qualifiedCount}
                        </td>
                        <td className="px-3 py-2.5 text-right text-slate-600">
                          {formatVnd(ref.projectedReward)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-bold text-amber-800">
                          {formatVnd(ref.qualifiedReward)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-semibold text-indigo-700">
                          {formatVnd(ref.paidReward)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-bold text-red-700">
                          {formatVnd(ref.unpaidReward)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Full Mode: Detailed Audit Log with Exact Timestamp */}
          {mode === "full" && report.rows.length > 0 && (
            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-xs sm:text-sm font-bold text-slate-800">
                  📋 Bảng đối soát chi tiết từng hồ sơ giới thiệu (Kèm Dấu thời gian chính xác tới giây)
                </h3>
                <span className="text-[11px] text-slate-500">
                  {report.rows.length} lượt
                </span>
              </div>
              <div className="overflow-x-auto max-h-[420px]">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-slate-50 border-b text-slate-500">
                    <tr>
                      <th className="text-left px-3 py-2 font-semibold">Mã & Thời gian gửi</th>
                      <th className="text-left px-3 py-2 font-semibold">Người giới thiệu</th>
                      <th className="text-left px-3 py-2 font-semibold">Bạn mới được GT</th>
                      <th className="text-left px-3 py-2 font-semibold">Ca & Ngày dự kiến</th>
                      <th className="text-left px-3 py-2 font-semibold">Trạng thái</th>
                      <th className="text-right px-3 py-2 font-semibold">Số ca HT</th>
                      <th className="text-right px-3 py-2 font-semibold">Mức thưởng</th>
                      <th className="text-center px-3 py-2 font-semibold">Chi trả</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {report.rows.map((r) => (
                      <tr key={r.rowNumber} className="hover:bg-amber-50/70">
                        <td className="px-3 py-2 font-mono">
                          <div className="font-bold text-red-700">{r.referralId}</div>
                          <div className="text-[11px] text-slate-500">{r.timestamp}</div>
                        </td>
                        <td className="px-3 py-2">
                          <div className="font-semibold text-slate-900">{r.referrerName}</div>
                          <div className="font-mono text-[11px] text-slate-500">{r.referrerPhone}</div>
                        </td>
                        <td className="px-3 py-2">
                          <div className="font-semibold text-slate-900">{r.candidateName}</div>
                          <div className="font-mono text-[11px] text-blue-700">{r.candidatePhone}</div>
                        </td>
                        <td className="px-3 py-2">
                          <div>{r.preferredShift}</div>
                          <div className="text-[11px] text-slate-500">Dự kiến: {r.expectedStartDate}</div>
                        </td>
                        <td className="px-3 py-2 font-medium text-slate-700">
                          {r.contactStatus}
                        </td>
                        <td className="px-3 py-2 text-right font-bold">
                          <span className={r.completedShifts >= 3 ? "text-emerald-700" : "text-slate-600"}>
                            {r.completedShifts}/3
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right font-bold text-amber-800">
                          {r.rewardAmount}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                              r.isPaid
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {r.isPaid ? "Đã trả" : "Chưa trả"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      ) : null}
    </section>
  );
}
