"use client";

import { useState, useEffect, useCallback } from "react";
import { Loader2, Gift, RefreshCw, ExternalLink } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface ReferralRow {
  rowNumber: number;
  timestamp: string;
  referralId: string;
  referrerName: string;
  referrerPhone: string;
  workHub: string;
  candidateName: string;
  candidatePhone: string;
  candidateBirthYear: string;
  hasIdAndVneid: string;
  preferredShift: string;
  expectedStartDate: string;
  confirmedRules: string;
  contactStatus: string;
  completedShifts: number;
  rewardAmount: string;
  isPaid: boolean;
}

const CONTACT_STATUSES = [
  "Mới gửi",
  "Đã chốt lịch",
  "Không nghe máy",
  "Hủy ca",
];

export default function AdminReferralsPage() {
  const [data, setData] = useState<ReferralRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingRow, setSavingRow] = useState<number | null>(null);

  const fetchReferrals = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/referrals", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setData(json.data || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchReferrals();
  }, [fetchReferrals]);

  const updateRow = async (
    row: ReferralRow,
    patch: Partial<
      Pick<
        ReferralRow,
        "contactStatus" | "completedShifts" | "rewardAmount" | "isPaid"
      >
    >,
  ) => {
    const updated = { ...row, ...patch };
    setData((prev) =>
      prev.map((r) => (r.rowNumber === row.rowNumber ? updated : r)),
    );
    setSavingRow(row.rowNumber);
    try {
      await fetch("/api/admin/referrals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rowNumber: updated.rowNumber,
          contactStatus: updated.contactStatus,
          completedShifts: updated.completedShifts,
          rewardAmount: updated.rewardAmount,
          isPaid: updated.isPaid,
        }),
      });
    } finally {
      setSavingRow(null);
    }
  };

  return (
    <div className="space-y-6 bg-white p-4 sm:p-6 rounded-xl shadow-sm border border-slate-200">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Gift className="text-[#D90000]" />
            Quản lý Giới thiệu Nhân sự (Referral)
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Tự động lưu Dấu thời gian gửi Form & tính mức thưởng 10.000đ / 20.000đ vào Google Sheet.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/gioi-thieu" target="_blank">
            <Button variant="outline" size="sm" className="gap-1.5 text-xs">
              <ExternalLink size={14} /> Mở Form Giới thiệu
            </Button>
          </Link>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchReferrals}
            className="gap-1.5 text-xs"
          >
            <RefreshCw size={14} /> Làm mới
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="py-16 flex justify-center">
          <Loader2 className="w-7 h-7 animate-spin text-red-600" />
        </div>
      ) : data.length === 0 ? (
        <div className="py-16 text-center text-slate-400 text-sm">
          Chưa có lượt giới thiệu nào.
        </div>
      ) : (
        <div className="border rounded-lg overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Dấu thời gian</TableHead>
                <TableHead>Người giới thiệu</TableHead>
                <TableHead>Kho / Hub</TableHead>
                <TableHead>Bạn mới</TableHead>
                <TableHead>Ca & Ngày dự kiến</TableHead>
                <TableHead>Trạng thái liên hệ</TableHead>
                <TableHead>Số ca HT</TableHead>
                <TableHead>Mức thưởng</TableHead>
                <TableHead>Đã chi trả</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((row) => (
                <TableRow key={row.rowNumber}>
                  <TableCell className="text-xs font-mono text-slate-600">
                    <div>{row.timestamp}</div>
                    <div className="font-bold text-red-700">{row.referralId}</div>
                  </TableCell>
                  <TableCell className="text-xs">
                    <div className="font-bold text-slate-900">{row.referrerName}</div>
                    <div className="text-slate-500 font-mono">{row.referrerPhone}</div>
                  </TableCell>
                  <TableCell className="text-xs max-w-[160px] whitespace-normal">
                    {row.workHub}
                  </TableCell>
                  <TableCell className="text-xs">
                    <div className="font-bold text-slate-900">
                      {row.candidateName} ({row.candidateBirthYear})
                    </div>
                    <div className="text-blue-700 font-mono">{row.candidatePhone}</div>
                    <div className="text-[11px] text-slate-500">{row.hasIdAndVneid}</div>
                  </TableCell>
                  <TableCell className="text-xs max-w-[180px] whitespace-normal">
                    <div className="font-medium">{row.preferredShift}</div>
                    <div className="text-slate-500">Dự kiến: {row.expectedStartDate}</div>
                  </TableCell>
                  <TableCell>
                    <select
                      disabled={savingRow === row.rowNumber}
                      value={row.contactStatus}
                      onChange={(e) =>
                        updateRow(row, { contactStatus: e.target.value })
                      }
                      className="h-8 px-2 rounded border border-slate-300 bg-white text-xs font-semibold"
                    >
                      {CONTACT_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </TableCell>
                  <TableCell>
                    <select
                      disabled={savingRow === row.rowNumber}
                      value={row.completedShifts}
                      onChange={(e) =>
                        updateRow(row, { completedShifts: Number(e.target.value) })
                      }
                      className="h-8 px-2 rounded border border-slate-300 bg-white text-xs font-bold"
                    >
                      {[0, 1, 2, 3].map((n) => (
                        <option key={n} value={n}>
                          {n} / 3 ca
                        </option>
                      ))}
                    </select>
                  </TableCell>
                  <TableCell>
                    <select
                      disabled={savingRow === row.rowNumber}
                      value={row.rewardAmount}
                      onChange={(e) =>
                        updateRow(row, { rewardAmount: e.target.value })
                      }
                      className="h-8 px-2 rounded border border-amber-300 bg-amber-50 text-xs font-bold text-amber-900"
                    >
                      <option value="10.000đ">10.000đ</option>
                      <option value="20.000đ">20.000đ</option>
                    </select>
                  </TableCell>
                  <TableCell>
                    <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={savingRow === row.rowNumber}
                        checked={row.isPaid}
                        onChange={(e) =>
                          updateRow(row, { isPaid: e.target.checked })
                        }
                        className="h-4 w-4 accent-green-600"
                      />
                      <span className={row.isPaid ? "text-green-700" : "text-slate-500"}>
                        {row.isPaid ? "Đã trả" : "Chưa trả"}
                      </span>
                    </label>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
