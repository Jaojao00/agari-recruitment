import type { SheetApplication } from "@/lib/google-sheets";

export interface PeriodSummary {
  total: number;
  newOrReceived: number;
  contactedOrInterview: number;
  passedOrHired: number;
  failedOrNoShow: number;
  conversionRate: number;
  byLocation: Record<string, number>;
  byShift: Record<string, number>;
}

export interface DailyTrendPoint {
  date: string; // YYYY-MM-DD
  label: string; // DD/MM
  total: number;
  passedOrHired: number;
  contacted: number;
  failed: number;
}

export interface ComparisonDeltaRow {
  name: string;
  countA: number;
  countB: number;
  diff: number;
}

export interface ComparisonReport {
  fromA: string;
  toA: string;
  fromB: string;
  toB: string;
  location: string;
  availableLocations: string[];
  periodA: PeriodSummary;
  periodB: PeriodSummary;
  locationComparison: ComparisonDeltaRow[];
  shiftComparison: ComparisonDeltaRow[];
  dailyTrend: DailyTrendPoint[];
}

export function getVietnamDateKey(offsetDays = 0): string {
  const now = new Date();
  const vnTime = new Date(
    now.toLocaleString("en-US", { timeZone: "Asia/Ho_Chi_Minh" }),
  );
  vnTime.setDate(vnTime.getDate() + offsetDays);
  const y = vnTime.getFullYear();
  const m = String(vnTime.getMonth() + 1).padStart(2, "0");
  const d = String(vnTime.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseSheetDateKey(value: unknown): string | null {
  if (!value) return null;
  const raw = String(value).trim();
  if (!raw) return null;

  // Match DD/MM/YYYY or D/M/YYYY (optionally followed by time)
  const dmyMatch = raw.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (dmyMatch) {
    const day = dmyMatch[1].padStart(2, "0");
    const month = dmyMatch[2].padStart(2, "0");
    const year = dmyMatch[3];
    return `${year}-${month}-${day}`;
  }

  // Match YYYY-MM-DD prefix directly
  const ymdMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (ymdMatch) {
    return `${ymdMatch[1]}-${ymdMatch[2]}-${ymdMatch[3]}`;
  }

  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;

  const vnStr = parsed.toLocaleDateString("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
  }); // YYYY-MM-DD
  return /^\d{4}-\d{2}-\d{2}$/.test(vnStr) ? vnStr : null;
}

const NEW_STATUSES = new Set(["NEW", "RECEIVED"]);
const CONTACTED_STATUSES = new Set([
  "CONTACTED",
  "SUPPLEMENT_DOCS",
  "INTERVIEW_SCHEDULED",
  "INTERVIEWED",
]);
const PASSED_STATUSES = new Set([
  "PASSED",
  "HIRED",
  "WAITING_ONBOARD",
  "WORKING",
]);
const FAILED_STATUSES = new Set([
  "FAILED",
  "NO_SHOW",
  "CANCELLED",
  "EXPIRED",
]);

function summarizeApps(apps: SheetApplication[]): PeriodSummary {
  let newOrReceived = 0;
  let contactedOrInterview = 0;
  let passedOrHired = 0;
  let failedOrNoShow = 0;
  const byLocation: Record<string, number> = {};
  const byShift: Record<string, number> = {};

  for (const app of apps) {
    const st = (app.status || "NEW").trim();
    if (NEW_STATUSES.has(st)) newOrReceived++;
    else if (CONTACTED_STATUSES.has(st)) contactedOrInterview++;
    else if (PASSED_STATUSES.has(st)) passedOrHired++;
    else if (FAILED_STATUSES.has(st)) failedOrNoShow++;

    const loc = (app.preferredLocation || "Chưa xác định").trim();
    byLocation[loc] = (byLocation[loc] || 0) + 1;

    const shift = (app.workSchedule || "Chưa chọn ca").trim();
    byShift[shift] = (byShift[shift] || 0) + 1;
  }

  const total = apps.length;
  const conversionRate =
    total > 0 ? Math.round((passedOrHired / total) * 1000) / 10 : 0;

  return {
    total,
    newOrReceived,
    contactedOrInterview,
    passedOrHired,
    failedOrNoShow,
    conversionRate,
    byLocation,
    byShift,
  };
}

function buildDeltaRows(
  mapA: Record<string, number>,
  mapB: Record<string, number>,
): ComparisonDeltaRow[] {
  const keys = new Set([...Object.keys(mapA), ...Object.keys(mapB)]);
  return Array.from(keys)
    .map((name) => {
      const countA = mapA[name] || 0;
      const countB = mapB[name] || 0;
      return { name, countA, countB, diff: countA - countB };
    })
    .sort((a, b) => b.countA + b.countB - (a.countA + a.countB));
}

export function buildComparisonReport(
  allApps: SheetApplication[],
  params: {
    fromA?: string;
    toA?: string;
    fromB?: string;
    toB?: string;
    location?: string;
    days?: number;
  },
): ComparisonReport {
  const today = getVietnamDateKey(0);
  const yesterday = getVietnamDateKey(-1);
  const fromA = params.fromA || today;
  const toA = params.toA || fromA;
  const fromB = params.fromB || yesterday;
  const toB = params.toB || fromB;
  const location = (params.location || "ALL").trim();
  const days = Math.min(31, Math.max(7, params.days || 14));

  const availableLocations = Array.from(
    new Set(
      allApps
        .map((a) => (a.preferredLocation || "").trim())
        .filter((l) => Boolean(l)),
    ),
  ).sort((a, b) => a.localeCompare(b, "vi"));

  const filteredApps =
    location && location !== "ALL"
      ? allApps.filter((a) => (a.preferredLocation || "").trim() === location)
      : allApps;

  const appsWithDate = filteredApps
    .map((app) => ({
      app,
      dateKey: parseSheetDateKey(app.appliedAt || app.createdAt),
    }))
    .filter((item): item is { app: SheetApplication; dateKey: string } =>
      Boolean(item.dateKey),
    );

  const appsA = appsWithDate
    .filter((item) => item.dateKey >= fromA && item.dateKey <= toA)
    .map((item) => item.app);
  const appsB = appsWithDate
    .filter((item) => item.dateKey >= fromB && item.dateKey <= toB)
    .map((item) => item.app);

  const periodA = summarizeApps(appsA);
  const periodB = summarizeApps(appsB);

  // Build daily trend for last N days (chronological)
  const dayMap = new Map<string, DailyTrendPoint>();
  for (let i = days - 1; i >= 0; i--) {
    const dKey = getVietnamDateKey(-i);
    const [, mm, dd] = dKey.split("-");
    dayMap.set(dKey, {
      date: dKey,
      label: `${dd}/${mm}`,
      total: 0,
      passedOrHired: 0,
      contacted: 0,
      failed: 0,
    });
  }

  for (const { app, dateKey } of appsWithDate) {
    const bucket = dayMap.get(dateKey);
    if (!bucket) continue;
    bucket.total++;
    const st = (app.status || "NEW").trim();
    if (PASSED_STATUSES.has(st)) bucket.passedOrHired++;
    else if (CONTACTED_STATUSES.has(st)) bucket.contacted++;
    else if (FAILED_STATUSES.has(st)) bucket.failed++;
  }

  return {
    fromA,
    toA,
    fromB,
    toB,
    location,
    availableLocations,
    periodA,
    periodB,
    locationComparison: buildDeltaRows(periodA.byLocation, periodB.byLocation),
    shiftComparison: buildDeltaRows(periodA.byShift, periodB.byShift),
    dailyTrend: Array.from(dayMap.values()),
  };
}
