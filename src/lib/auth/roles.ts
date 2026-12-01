export type AdminRole = "admin" | "consultant";

export interface AppAdminUser {
  uid: string;
  email: string | null;
  displayName?: string | null;
  role: AdminRole;
}

export const CONSULTANT_EMAILS = [
  "tuvan@agari.vn",
  "tuvan2@agari.vn",
  "tuvan3@agari.vn",
  "cskh@agari.vn",
];

export function getAdminRole(email?: string | null): AdminRole {
  const normalized = (email || "").trim().toLowerCase();
  if (!normalized) return "admin";
  if (CONSULTANT_EMAILS.includes(normalized)) return "consultant";
  const localPart = normalized.split("@")[0] || "";
  if (
    localPart.startsWith("tuvan") ||
    localPart.startsWith("cskh") ||
    localPart.startsWith("consultant")
  ) {
    return "consultant";
  }
  return "admin";
}
