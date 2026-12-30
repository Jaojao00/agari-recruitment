"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Application, ApplicationStatus } from "@/lib/firebase/models";
import {
  APPLICATION_STATUS_OPTIONS,
  CLOSED_APPLICATION_STATUSES,
  getApplicationStatusMeta,
} from "@/lib/constants/application-status";
import { useDebounce } from "@/lib/utils"; // I'll need to create this hook
import { Eye, EyeOff, Loader2, Search } from "lucide-react";
import MeKongApplications from "./MeKongApplications";

function ApplicationsContent() {
  const searchParams = useSearchParams();
  const jobIdFilter = searchParams.get("jobId");

  const [data, setData] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 500);
  const [statusFilter, setStatusFilter] = useState("ACTIVE");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [revealedCccd, setRevealedCccd] = useState<Record<string, boolean>>({});
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);

  const useTabbedView = Boolean(
    jobIdFilter &&
      (jobIdFilter.includes("lap-vo-dong-thap") ||
        jobIdFilter.includes("thot-not-can-tho") ||
        jobIdFilter.includes("hcm-") ||
        jobIdFilter.includes("tech-link-quan-7") ||
        jobIdFilter.includes("warehouse-rotating-shift") ||
        jobIdFilter.includes("soc-trang") ||
        jobIdFilter.includes("long-thoi-can-tho") ||
        jobIdFilter.includes("spx-fulltime") ||
        jobIdFilter.includes("agari-part-time") ||
        jobIdFilter.includes("ben-cat-binh-duong")),
  );

  const fetchApplications = useCallback(async () => {
    if (useTabbedView) return;
    setLoading(true);
    try {
      const query = new URLSearchParams();
      if (debouncedSearch) query.append("search", debouncedSearch);
      if (jobIdFilter) query.append("jobId", jobIdFilter);
      if (statusFilter && statusFilter !== "ALL")
        query.append("status", statusFilter);
      query.append("page", page.toString());

      const res = await fetch(`/api/admin/applications?${query.toString()}`);
      const json = res.ok ? await res.json() : { data: [] };
      if (json.data) {
        setData(json.data);
        setTotalPages(json.totalPages);
        setTotal(json.total);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, page, jobIdFilter, useTabbedView]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchApplications();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fetchApplications]);

  const getStatusBadge = (status: string) => {
    const mapped = getApplicationStatusMeta(status);
    return (
      <span
        className={`px-2 py-1 rounded-full text-xs font-semibold ${mapped.color}`}
      >
        {mapped.label}
      </span>
    );
  };

  const maskCCCD = (cccd: string) => {
    if (!cccd || cccd.length < 4) return "********";
    return `********${cccd.slice(-4)}`;
  };

  const updateStatus = async (
    application: Application,
    status: ApplicationStatus,
  ) => {
    setUpdatingStatus(application.id || null);
    try {
      const response = await fetch(
        `/api/admin/applications/${application.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        },
      );
      if (!response.ok) throw new Error("Không thể cập nhật trạng thái");
      setData((current) => {
        if (
          statusFilter === "ACTIVE" &&
          CLOSED_APPLICATION_STATUSES.includes(status)
        ) {
          return current.filter((item) => item.id !== application.id);
        }
        return current.map((item) =>
          item.id === application.id ? { ...item, status } : item,
        );
      });
    } catch (error) {
      console.error(error);
      await fetchApplications();
    } finally {
      setUpdatingStatus(null);
    }
  };

  if (useTabbedView && jobIdFilter) {
    return <MeKongApplications key={jobIdFilter} jobIdFilter={jobIdFilter} />;
  }

  return (
    <div className="space-y-4 md:space-y-6 bg-white p-3.5 md:p-6 rounded-xl shadow-sm border border-gray-100">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-lg md:text-2xl font-bold text-gray-900">
          Quản lý hồ sơ ứng tuyển
        </h1>
        <div className="shrink-0 text-xs md:text-sm text-gray-500 bg-slate-100 px-2.5 py-1 rounded-full">
          Tổng: <span className="font-bold text-gray-900">{total}</span>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2.5 md:gap-4">
        <div className="relative flex-1">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            size={18}
          />
          <Input
            placeholder="Tìm theo tên, mã hồ sơ, CCCD, SĐT..."
            className="pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="w-full md:w-48">
          <Select
            value={statusFilter}
            onValueChange={(val) => {
              setStatusFilter(val || "");
              setPage(1);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Tất cả trạng thái" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ACTIVE">Đang mở (Cần xử lý)</SelectItem>
              <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
              {APPLICATION_STATUS_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Mobile Card View (< md) */}
      <div className="md:hidden space-y-2.5">
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
          </div>
        ) : data.length === 0 ? (
          <div className="text-center py-12 text-sm text-gray-500 border rounded-xl">
            Không tìm thấy ứng viên phù hợp.
          </div>
        ) : (
          data.map((app) => (
            <div
              key={app.id}
              className="border border-slate-200 rounded-xl p-3 bg-white shadow-xs space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs font-bold text-red-700 shrink-0">
                    {app.applicationId}
                  </span>
                  {app.opsCode ? (
                    <span className="text-[11px] font-mono font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 truncate">
                      {app.opsCode}
                    </span>
                  ) : null}
                </div>
                <Link href={`/admin/applications/${app.id}`} className="shrink-0">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs text-blue-600 hover:text-blue-800"
                  >
                    <Eye size={14} className="mr-1" /> Xem
                  </Button>
                </Link>
              </div>

              <div>
                <div className="font-bold text-sm text-slate-900">
                  {app.fullName}
                </div>
                <div className="text-xs text-slate-600 mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                  <span className="font-medium text-slate-800">{app.phone}</span>
                  <span>• {app.gender || "-"}</span>
                  {app.dateOfBirth ? <span>• {app.dateOfBirth}</span> : null}
                </div>
              </div>

              <div className="text-xs text-slate-600 bg-slate-50 rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-semibold text-slate-800 truncate">
                    {(app.jobTitle === "Lao động phổ thông AGARI Part-time"
                      ? "Nhân viên kho part-time"
                      : app.jobTitle) || "Nhân viên kho - Ca xoay"}
                  </div>
                  {app.workSchedule ? (
                    <div className="text-[11px] text-slate-500 truncate">
                      {app.workSchedule}
                    </div>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setRevealedCccd((current) => ({
                      ...current,
                      [app.id || ""]: !current[app.id || ""],
                    }))
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-500 shrink-0"
                >
                  <span>
                    {revealedCccd[app.id || ""] ? app.cccd : maskCCCD(app.cccd)}
                  </span>
                  {revealedCccd[app.id || ""] ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
              </div>

              <Select
                value={app.status}
                onValueChange={(value) => {
                  if (value) {
                    updateStatus(app, value as ApplicationStatus);
                  }
                }}
                disabled={updatingStatus === app.id}
              >
                <SelectTrigger className="w-full h-9 text-xs">
                  <SelectValue>{getStatusBadge(app.status)}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {APPLICATION_STATUS_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))
        )}
      </div>

      {/* Desktop Table View (>= md) */}
      <div className="hidden md:block border rounded-md">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Mã hồ sơ</TableHead>
              <TableHead>Vị trí</TableHead>
              <TableHead>Mã Ops</TableHead>
              <TableHead>Họ và tên</TableHead>
              <TableHead>Ngày sinh</TableHead>
              <TableHead>Số CCCD</TableHead>
              <TableHead>Số điện thoại</TableHead>
              <TableHead>Giới tính</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead className="text-right">Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={10} className="text-center h-32">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto text-gray-400" />
                </TableCell>
              </TableRow>
            ) : data.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={10}
                  className="text-center h-32 text-gray-500"
                >
                  Không tìm thấy ứng viên phù hợp.
                </TableCell>
              </TableRow>
            ) : (
              data.map((app) => (
                <TableRow key={app.id}>
                  <TableCell className="font-medium text-red-700">
                    {app.applicationId}
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">
                      <p className="font-semibold">
                        {(app.jobTitle === "Lao động phổ thông AGARI Part-time" ? "Nhân viên kho part-time" : app.jobTitle) || "Nhân viên kho - Ca xoay"}
                      </p>
                      {app.workSchedule ? (
                        <p className="text-xs text-gray-500">
                          {app.workSchedule}
                        </p>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-sm text-gray-700">{app.opsCode || "-"}</TableCell>
                  <TableCell className="font-semibold">
                    {app.fullName}
                  </TableCell>
                  <TableCell>{app.dateOfBirth || "-"}</TableCell>
                  <TableCell>
                    <button
                      type="button"
                      title={
                        revealedCccd[app.id || ""]
                          ? "Ẩn số CCCD"
                          : "Hiện số CCCD"
                      }
                      onClick={() =>
                        setRevealedCccd((current) => ({
                          ...current,
                          [app.id || ""]: !current[app.id || ""],
                        }))
                      }
                      className="inline-flex items-center gap-2 text-gray-600 hover:text-red-700"
                    >
                      <span className="font-mono">
                        {revealedCccd[app.id || ""]
                          ? app.cccd
                          : maskCCCD(app.cccd)}
                      </span>
                      {revealedCccd[app.id || ""] ? (
                        <EyeOff size={15} />
                      ) : (
                        <Eye size={15} />
                      )}
                    </button>
                  </TableCell>
                  <TableCell>{app.phone}</TableCell>
                  <TableCell>{app.gender || "-"}</TableCell>
                  <TableCell>
                    <Select
                      value={app.status}
                      onValueChange={(value) => {
                        if (value) {
                          updateStatus(app, value as ApplicationStatus);
                        }
                      }}
                      disabled={updatingStatus === app.id}
                    >
                      <SelectTrigger className="min-w-[150px]">
                        <SelectValue>{getStatusBadge(app.status)}</SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {APPLICATION_STATUS_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="text-right">
                    <Link href={`/admin/applications/${app.id}`}>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-blue-600 hover:text-blue-800"
                      >
                        <Eye size={16} className="mr-1" /> Xem
                      </Button>
                    </Link>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-2 mt-4">
          <Button
            variant="outline"
            size="sm"
            disabled={page === 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Trước
          </Button>
          <span className="text-sm text-gray-500">
            Trang {page} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page === totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Sau
          </Button>
        </div>
      )}
    </div>
  );
}

export default function ApplicationsPage() {
  return (
    <Suspense fallback={<div className="p-8 flex justify-center"><Loader2 className="animate-spin text-red-600" /></div>}>
      <ApplicationsContent />
    </Suspense>
  );
}