import React, { useState, useEffect, useCallback } from "react";
import { Application, ApplicationStatus } from "@/lib/firebase/models";
import {
  APPLICATION_STATUS_OPTIONS,
  getApplicationStatusMeta,
} from "@/lib/constants/application-status";
import { Loader2, Eye, EyeOff, Clock, Filter } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import Link from "next/link";

type TrackingRow = {
  rowNumber: number;
  stt: string;
  fullName: string;
  phone: string;
  opsCode: string;
  cvDate: string;
  screeningResult: string;
  interviewDate: string;
  interviewResult: string;
  offerDate: string;
  offerConfirmed: string;
  joinDate: string;
  team: string; // the tracking sheet uses "team" not "caTeam" according to UI
  status: string;
  note: string;
};

export default function MeKongApplications({ jobIdFilter = "lap-vo-dong-thap,thot-not-can-tho" }: { jobIdFilter?: string }) {
  const [data, setData] = useState<Application[]>([]);
  const [trackings, setTrackings] = useState<TrackingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(0);
  const [shiftFilter, setShiftFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);
  const [revealedCccd, setRevealedCccd] = useState<Record<string, boolean>>({});
  
  const [editingRow, setEditingRow] = useState<TrackingRow | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/applications?jobId=${encodeURIComponent(jobIdFilter)}&limit=1000&status=ALL`);
      const json = res.ok ? await res.json() : { data: [] };
      if (json.data) {
        setData(json.data);
      }
      
      const trackRes = await fetch(`/api/admin/tracking`);
      const trackJson = trackRes.ok ? await trackRes.json() : { data: [] };
      if (trackJson.data) {
        setTrackings(trackJson.data);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, [jobIdFilter]);

  const fetchTrackingsOnly = async () => {
    const trackRes = await fetch(`/api/admin/tracking`);
    const trackJson = trackRes.ok ? await trackRes.json() : { data: [] };
    if (trackJson.data) {
      setTrackings(trackJson.data);
    }
  };

  useEffect(() => {
    setShiftFilter("ALL");
    setStatusFilter("ALL");
    fetchApplications();
  }, [fetchApplications]);

  const updateStatus = async (application: Application, status: ApplicationStatus) => {
    setUpdatingStatus(application.id || null);
    try {
      const response = await fetch(`/api/admin/applications/${application.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) throw new Error("Không thể cập nhật trạng thái");
      setData((current) => current.map((item) => (item.id === application.id ? { ...item, status } : item)));
      if (status === "PASSED") {
        await fetchTrackingsOnly();
      }
    } catch (error) {
      console.error(error);
      await fetchApplications();
    } finally {
      setUpdatingStatus(null);
    }
  };

  const openTrackingUpdate = (app: Application) => {
    const existing = trackings.find(t => t.phone === app.phone);
    if (existing) {
      setEditingRow(existing);
    } else {
      const today = new Date();
      const todayStr = `${today.getDate().toString().padStart(2, "0")}/${(today.getMonth() + 1).toString().padStart(2, "0")}/${today.getFullYear()}`;
      setEditingRow({
        rowNumber: -1,
        stt: "",
        fullName: app.fullName || "",
        phone: app.phone || "",
        opsCode: app.opsCode || "",
        cvDate: todayStr,
        screeningResult: "",
        interviewDate: "",
        interviewResult: "",
        offerDate: "",
        offerConfirmed: "",
        joinDate: "",
        team: app.workSchedule || app.jobTitle || "",
        status: "Mới",
        note: "",
      });
    }
  };

  const handleSaveTracking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRow) return;
    setIsSaving(true);
    try {
      if (editingRow.rowNumber === -1) {
        await fetch("/api/admin/tracking", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(editingRow),
        });
      } else {
        await fetch(`/api/admin/tracking/${editingRow.rowNumber}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(editingRow),
        });
      }
      await fetchTrackingsOnly();
      setEditingRow(null);
    } catch (err) {
      console.error(err);
      alert("Lỗi khi lưu thông tin");
    } finally {
      setIsSaving(false);
    }
  };

  const tabs = [
    { label: "TIẾP NHẬN/ ĐANG XỬ LÝ", statuses: ["NEW", "RECEIVED"] },
    { label: "ĐÃ LIÊN HỆ/ ĐÃ XỬ LÝ", statuses: ["CONTACTED", "SUPPLEMENT_DOCS", "INTERVIEW_SCHEDULED", "INTERVIEWED"] },
    { label: "CHƯA PHÙ HỢP", statuses: ["FAILED", "NO_SHOW", "CANCELLED", "EXPIRED"] },
    { label: "CHỜ NHẬN VIỆC", statuses: ["WAITING_ONBOARD"] },
    { label: "ĐẠT / NHẬN VIỆC", statuses: ["PASSED", "HIRED", "WORKING"] },
  ];

  const shiftOptions = Array.from(
    new Set(
      data
        .map((app) => (app.workSchedule || "").trim())
        .filter((s) => Boolean(s)),
    ),
  ).sort((a, b) => a.localeCompare(b, "vi"));

  const getShiftFilteredData = (tabIndex: number) => {
    return data.filter((app) => {
      const matchStatus = tabs[tabIndex].statuses.includes(app.status || "NEW");
      if (!matchStatus) return false;
      if (shiftFilter === "ALL") return true;
      if (shiftFilter === "__EMPTY__") return !(app.workSchedule || "").trim();
      return (app.workSchedule || "").trim() === shiftFilter;
    });
  };

  const getFilteredData = (tabIndex: number) => {
    const list = getShiftFilteredData(tabIndex);
    if (tabIndex !== activeTab || statusFilter === "ALL") return list;
    return list.filter((app) => (app.status || "NEW") === statusFilter);
  };

  const activeTabShiftData = getShiftFilteredData(activeTab);
  const activeTabStatusOptions = tabs[activeTab].statuses.map((st) => {
    const meta = getApplicationStatusMeta(st);
    const count = activeTabShiftData.filter(
      (app) => (app.status || "NEW") === st,
    ).length;
    return { value: st, label: meta.label, count };
  });

  const maskCCCD = (cccd: string) => {
    if (!cccd || cccd.length < 4) return "********";
    return `********${cccd.slice(-4)}`;
  };

  const getStatusBadge = (status: string) => {
    const mapped = getApplicationStatusMeta(status);
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${mapped.color}`}>
        {mapped.label}
      </span>
    );
  };

  return (
    <>
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden min-h-[500px]">
        {/* Tabs & Filters */}
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between border-b border-gray-200 gap-2 xl:gap-4 md:pr-4">
          <div className="flex flex-wrap gap-1.5 p-2.5 bg-slate-50/70 border-b border-slate-100 md:border-b-0 md:bg-transparent md:p-0 md:flex-nowrap md:overflow-x-auto no-scrollbar">
            {tabs.map((tab, idx) => {
              const count = getShiftFilteredData(idx).length;
              const isActive = activeTab === idx;
              return (
                <button
                  key={idx}
                  onClick={() => {
                    setActiveTab(idx);
                    setStatusFilter("ALL");
                  }}
                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition-colors whitespace-nowrap md:rounded-none md:border-0 md:bg-transparent md:px-5 md:py-4 md:text-sm md:font-semibold ${
                    isActive
                      ? "bg-[#D90000] text-white border-[#D90000] shadow-xs md:shadow-none md:border-b-2 md:border-[#D90000] md:text-[#D90000]"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100 md:text-gray-500 md:hover:text-gray-700 md:hover:bg-transparent"
                  }`}
                >
                  {tab.label} ({count})
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2 px-2.5 pb-2.5 md:flex md:flex-wrap md:items-center md:gap-2.5 md:px-3 xl:px-0 xl:pb-0 shrink-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-gray-500 whitespace-nowrap">
                <Clock size={14} className="text-[#D90000]" />
                Ca làm:
              </span>
              <Select value={shiftFilter} onValueChange={(val) => setShiftFilter(val || "ALL")}>
                <SelectTrigger className="h-8 w-full md:min-w-[175px] sm:w-[210px] bg-slate-50 text-xs font-semibold">
                  <SelectValue>
                    {shiftFilter === "ALL"
                      ? `Tất cả ca làm việc (${data.length})`
                      : shiftFilter === "__EMPTY__"
                        ? "Chưa chọn ca"
                        : shiftFilter}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Tất cả ca làm việc ({data.length})</SelectItem>
                  {shiftOptions.map((shift) => {
                    const shiftCount = data.filter(
                      (app) => (app.workSchedule || "").trim() === shift,
                    ).length;
                    return (
                      <SelectItem key={shift} value={shift}>
                        {shift} ({shiftCount})
                      </SelectItem>
                    );
                  })}
                  {data.some((app) => !(app.workSchedule || "").trim()) && (
                    <SelectItem value="__EMPTY__">
                      Chưa chọn ca ({data.filter((app) => !(app.workSchedule || "").trim()).length})
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-1.5 min-w-0">
              <span className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-gray-500 whitespace-nowrap">
                <Filter size={13} className="text-[#D90000]" />
                Trạng thái:
              </span>
              <Select value={statusFilter} onValueChange={(val) => setStatusFilter(val || "ALL")}>
                <SelectTrigger className="h-8 w-full md:min-w-[165px] sm:w-[195px] bg-slate-50 text-xs font-semibold">
                  <SelectValue>
                    {statusFilter === "ALL"
                      ? `Tất cả trạng thái (${activeTabShiftData.length})`
                      : `${getApplicationStatusMeta(statusFilter).label} (${activeTabStatusOptions.find((o) => o.value === statusFilter)?.count ?? 0})`}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">
                    Tất cả trạng thái ({activeTabShiftData.length})
                  </SelectItem>
                  {activeTabStatusOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label} ({opt.count})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-3 sm:p-4 overflow-x-auto">
          {loading ? (
            <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-gray-400" /></div>
          ) : getFilteredData(activeTab).length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-gray-400">
              <p className="text-base sm:text-lg">Không có dữ liệu.</p>
            </div>
          ) : (
            <>
              {/* Mobile Card View (< md) */}
              <div className="md:hidden space-y-3">
                {getFilteredData(activeTab).map((app) => (
                  <div
                    key={app.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-2.5 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono text-xs font-bold text-red-700">
                            {app.applicationId}
                          </span>
                          {app.opsCode ? (
                            <span className="text-[11px] font-mono font-semibold px-1.5 py-0.5 rounded bg-slate-200/80 text-slate-800">
                              {app.opsCode}
                            </span>
                          ) : null}
                        </div>
                        <h3 className="font-bold text-sm text-slate-900 truncate mt-0.5">
                          {app.fullName}
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          {app.gender || "-"} • NS: {app.dateOfBirth || "-"}
                        </p>
                      </div>
                      <Link href={`/admin/applications/${encodeURIComponent(app.id || "")}`}>
                        <Button variant="outline" size="sm" className="h-8 px-2.5 text-xs text-blue-700 border-blue-200 bg-white">
                          <Eye size={14} className="mr-1" /> Chi tiết
                        </Button>
                      </Link>
                    </div>

                    <div className="text-xs text-slate-700 bg-white rounded-lg p-2.5 border border-slate-100 space-y-1">
                      <p className="font-semibold text-slate-900">
                        {(app.jobTitle === "Lao động phổ thông AGARI Part-time" ? "Nhân viên kho part-time" : app.jobTitle) || "Nhân viên kho - Ca xoay"}
                      </p>
                      {app.workSchedule && (
                        <p className="text-[11px] text-slate-500">{app.workSchedule}</p>
                      )}
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-[11px]">
                        <a href={`tel:${app.phone}`} className="font-mono font-bold text-blue-700 underline">
                          📞 {app.phone}
                        </a>
                        <a
                          href={`https://zalo.me/${app.phone}`}
                          target="_blank"
                          rel="noreferrer"
                          className="font-semibold text-sky-600 underline"
                        >
                          Zalo
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedCccd((current) => ({
                              ...current,
                              [app.id || ""]: !current[app.id || ""],
                            }))
                          }
                          className="inline-flex items-center gap-1 text-slate-600"
                        >
                          <span className="font-mono">
                            CCCD: {revealedCccd[app.id || ""] ? app.cccd : maskCCCD(app.cccd)}
                          </span>
                          {revealedCccd[app.id || ""] ? <EyeOff size={12} /> : <Eye size={12} />}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span className="text-[11px] font-semibold text-slate-500">Trạng thái:</span>
                      <Select
                        value={app.status || "NEW"}
                        onValueChange={(value) => updateStatus(app, value as ApplicationStatus)}
                        disabled={updatingStatus === app.id}
                      >
                        <SelectTrigger className="h-8 w-[165px] bg-white text-xs">
                          <SelectValue>{getStatusBadge(app.status || "NEW")}</SelectValue>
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
                  </div>
                ))}
              </div>

              {/* Desktop Table View (>= md) */}
              <div className="hidden md:block">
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
                {getFilteredData(activeTab).map((app) => (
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
                        title={revealedCccd[app.id || ""] ? "Ẩn số CCCD" : "Hiện số CCCD"}
                        onClick={() =>
                          setRevealedCccd((current) => ({
                            ...current,
                            [app.id || ""]: !current[app.id || ""],
                          }))
                        }
                        className="inline-flex items-center gap-2 text-gray-600 hover:text-red-700"
                      >
                        <span className="font-mono">
                          {revealedCccd[app.id || ""] ? app.cccd : maskCCCD(app.cccd)}
                        </span>
                        {revealedCccd[app.id || ""] ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </TableCell>
                    <TableCell>{app.phone}</TableCell>
                    <TableCell>{app.gender || "-"}</TableCell>
                    <TableCell>
                      <Select
                        value={app.status || "NEW"}
                        onValueChange={(value) => updateStatus(app, value as ApplicationStatus)}
                        disabled={updatingStatus === app.id}
                      >
                        <SelectTrigger className="min-w-[150px]">
                          <SelectValue>{getStatusBadge(app.status || "NEW")}</SelectValue>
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
                      <Link href={`/admin/applications/${encodeURIComponent(app.id || "")}`}>
                        <Button variant="ghost" size="sm" className="text-blue-600 hover:text-blue-800">
                          <Eye size={16} className="mr-1" /> Chi tiết
                        </Button>
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
              </div>
            </>
          )}
        </div>
      </div>

      {editingRow && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="font-bold text-lg">{editingRow.rowNumber === -1 ? "Thêm mới hồ sơ theo dõi" : "Cập nhật thông tin theo dõi"}</h2>
              <Button variant="ghost" size="sm" onClick={() => setEditingRow(null)}>Đóng</Button>
            </div>
            <form onSubmit={handleSaveTracking} className="flex-1 overflow-y-auto p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="text-xs font-bold text-slate-500 mb-1 block">Họ tên *</label>
                  <Input required value={editingRow.fullName} onChange={e => setEditingRow({...editingRow, fullName: e.target.value})} />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 mb-1 block">SĐT *</label>
                  <Input required value={editingRow.phone} onChange={e => setEditingRow({...editingRow, phone: e.target.value})} />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 mb-1 block">STT</label>
                  <Input value={editingRow.stt} onChange={e => setEditingRow({...editingRow, stt: e.target.value})} />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 mb-1 block">Mã Ops</label>
                  <Input value={editingRow.opsCode} onChange={e => setEditingRow({...editingRow, opsCode: e.target.value})} />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 mb-1 block">Ngày nhận CV</label>
                  <DatePicker value={editingRow.cvDate || ""} onChange={(val) => setEditingRow({...editingRow, cvDate: val})} />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 mb-1 block">Kết quả sàng lọc</label>
                  <Input value={editingRow.screeningResult} onChange={e => setEditingRow({...editingRow, screeningResult: e.target.value})} />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 mb-1 block">Ngày PV</label>
                  <DatePicker value={editingRow.interviewDate || ""} onChange={(val) => setEditingRow({...editingRow, interviewDate: val})} />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 mb-1 block">Kết quả PV</label>
                  <Input value={editingRow.interviewResult} onChange={e => setEditingRow({...editingRow, interviewResult: e.target.value})} />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 mb-1 block">Ngày gửi offer</label>
                  <DatePicker value={editingRow.offerDate || ""} onChange={(val) => setEditingRow({...editingRow, offerDate: val})} />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 mb-1 block">Xác nhận nhận việc</label>
                  <DatePicker value={editingRow.offerConfirmed || ""} onChange={(val) => setEditingRow({...editingRow, offerConfirmed: val})} />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 mb-1 block">Ngày nhận việc</label>
                  <DatePicker value={editingRow.joinDate || ""} onChange={(val) => setEditingRow({...editingRow, joinDate: val})} />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 mb-1 block">Ca/Team</label>
                  <Input value={editingRow.team} onChange={e => setEditingRow({...editingRow, team: e.target.value})} />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 mb-1 block">Trạng thái</label>
                  <Select value={editingRow.status || "Chưa rõ"} onValueChange={val => setEditingRow({...editingRow, status: val || ""})}>
                    <SelectTrigger className="w-full h-10">
                      <SelectValue placeholder="Chọn trạng thái" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Mới">Mới</SelectItem>
                      <SelectItem value="Đang xử lý">Đang xử lý</SelectItem>
                      <SelectItem value="Đã liên hệ">Đã liên hệ</SelectItem>
                      <SelectItem value="Chưa phù hợp">Chưa phù hợp</SelectItem>
                      <SelectItem value="Từ chối Offer">Từ chối Offer</SelectItem>
                      <SelectItem value="Đồng ý Offer">Đồng ý Offer</SelectItem>
                      <SelectItem value="Đã nhận việc">Đã nhận việc</SelectItem>
                      <SelectItem value="Đã nghỉ việc">Đã nghỉ việc</SelectItem>
                      <SelectItem value="Chưa rõ">Chưa rõ</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="md:col-span-2">
                  <label className="text-xs font-bold text-slate-500 mb-1 block">Ghi chú</label>
                  <Input value={editingRow.note} onChange={e => setEditingRow({...editingRow, note: e.target.value})} />
                </div>
              </div>
              <div className="mt-8 flex justify-end gap-3 pt-4 border-t border-slate-100">
                <Button type="button" variant="outline" onClick={() => setEditingRow(null)} disabled={isSaving}>Hủy</Button>
                <Button type="submit" className="bg-[#D90000] hover:bg-red-700 text-white min-w-[120px]" disabled={isSaving}>
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                  Lưu thay đổi
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}