import type { ApplicationStatus } from "@/lib/firebase/models";

export interface ApplicationStatusOption {
  value: ApplicationStatus;
  label: string;
  color: string;
  borderColor: string;
  emailLabel?: string;
}

export const APPLICATION_STATUS_OPTIONS: ApplicationStatusOption[] = [
  {
    value: "NEW",
    label: "Đang xử lý",
    color: "bg-blue-100 text-blue-800",
    borderColor: "border-blue-200",
  },
  {
    value: "RECEIVED",
    label: "Đã nhận hồ sơ",
    color: "bg-sky-100 text-sky-800",
    borderColor: "border-sky-200",
  },
  {
    value: "CONTACTED",
    label: "Đã liên hệ",
    color: "bg-amber-100 text-amber-800",
    borderColor: "border-amber-200",
  },
  {
    value: "SUPPLEMENT_DOCS",
    label: "Chờ bổ sung hồ sơ",
    color: "bg-yellow-100 text-yellow-800",
    borderColor: "border-yellow-200",
  },
  {
    value: "INTERVIEW_SCHEDULED",
    label: "Lịch phỏng vấn",
    color: "bg-orange-100 text-orange-800",
    borderColor: "border-orange-200",
    emailLabel: "Lịch hẹn phỏng vấn",
  },
  {
    value: "INTERVIEWED",
    label: "Đã phỏng vấn",
    color: "bg-purple-100 text-purple-800",
    borderColor: "border-purple-200",
  },
  {
    value: "PASSED",
    label: "Đạt",
    color: "bg-emerald-100 text-emerald-800",
    borderColor: "border-emerald-200",
    emailLabel: "ĐẠT PHỎNG VẤN",
  },
  {
    value: "HIRED",
    label: "Đã trúng tuyển",
    color: "bg-green-100 text-green-800",
    borderColor: "border-green-200",
    emailLabel: "ĐÃ TRÚNG TUYỂN",
  },
  {
    value: "WAITING_ONBOARD",
    label: "Chờ nhận việc",
    color: "bg-indigo-100 text-indigo-800",
    borderColor: "border-indigo-200",
    emailLabel: "CHỜ NHẬN VIỆC",
  },
  {
    value: "WORKING",
    label: "Đã nhận việc",
    color: "bg-teal-100 text-teal-800",
    borderColor: "border-teal-200",
    emailLabel: "ĐÃ NHẬN VIỆC",
  },
  {
    value: "FAILED",
    label: "Chưa phù hợp",
    color: "bg-red-100 text-red-800",
    borderColor: "border-red-200",
  },
  {
    value: "NO_SHOW",
    label: "Không đến / Hủy lịch",
    color: "bg-rose-100 text-rose-800",
    borderColor: "border-rose-200",
  },
  {
    value: "CANCELLED",
    label: "Đã hủy",
    color: "bg-slate-200 text-slate-700",
    borderColor: "border-slate-300",
  },
  {
    value: "EXPIRED",
    label: "Hết hạn",
    color: "bg-gray-100 text-gray-700",
    borderColor: "border-gray-200",
  },
];

export const APPLICATION_STATUS_MAP: Record<string, ApplicationStatusOption> =
  Object.fromEntries(
    APPLICATION_STATUS_OPTIONS.map((option) => [option.value, option]),
  );

export const CLOSED_APPLICATION_STATUSES: ApplicationStatus[] = [
  "PASSED",
  "HIRED",
  "WAITING_ONBOARD",
  "WORKING",
  "FAILED",
  "NO_SHOW",
  "EXPIRED",
  "CANCELLED",
];

export function getApplicationStatusMeta(status?: string): ApplicationStatusOption {
  const key = (status || "NEW").trim();
  return (
    APPLICATION_STATUS_MAP[key] || {
      value: (key || "NEW") as ApplicationStatus,
      label: key || "Đang xử lý",
      color: "bg-gray-100 text-gray-800",
      borderColor: "border-gray-200",
    }
  );
}

export function getApplicationStatusLabel(status?: string): string {
  return getApplicationStatusMeta(status).label;
}
