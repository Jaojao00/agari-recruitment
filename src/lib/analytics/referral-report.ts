import type { ReferralRecord } from "@/lib/google-sheets/referrals";

export interface ReferrerBreakdown {
  referrerKey: string;
  referrerName: string;
  referrerPhone: string;
  workHub: string;
  totalReferred: number;
  eligibleDocs: number;
  qualifiedCount: number; // completedShifts >= 3
  projectedReward: number;
  qualifiedReward: number;
  paidReward: number;
  unpaidReward: number;
}

export interface ReferralAnalyticsReport {
  totalReferrals: number;
  eligibleDocsCount: number;
  scheduledCount: number;
  qualifiedCount: number;
  totalProjectedReward: number;
  totalQualifiedReward: number;
  paidReward: number;
  unpaidReward: number;
  availableHubs: string[];
  byReferrer: ReferrerBreakdown[];
  byHub: { name: string; count: number; qualified: number }[];
  byShift: { name: string; count: number }[];
  rows: ReferralRecord[];
}

export function parseRewardNumber(rewardStr?: string): number {
  const digits = String(rewardStr || "").replace(/\D/g, "");
  return digits ? parseInt(digits, 10) : 0;
}

export function buildReferralReport(
  allRows: ReferralRecord[],
  hubFilter = "ALL",
): ReferralAnalyticsReport {
  const availableHubs = Array.from(
    new Set(allRows.map((r) => r.workHub.trim()).filter(Boolean)),
  ).sort((a, b) => a.localeCompare(b, "vi"));

  const rows =
    hubFilter && hubFilter !== "ALL"
      ? allRows.filter((r) => r.workHub.trim() === hubFilter.trim())
      : allRows;

  let eligibleDocsCount = 0;
  let scheduledCount = 0;
  let qualifiedCount = 0;
  let totalProjectedReward = 0;
  let totalQualifiedReward = 0;
  let paidReward = 0;

  const refMap = new Map<string, ReferrerBreakdown>();
  const hubMap = new Map<string, { count: number; qualified: number }>();
  const shiftMap = new Map<string, number>();

  for (const r of rows) {
    const hasDocs = r.hasIdAndVneid.toLowerCase().includes("đã có đủ");
    if (hasDocs) eligibleDocsCount++;
    if (r.contactStatus === "Đã chốt lịch") scheduledCount++;

    const isQualified = r.completedShifts >= 3;
    if (isQualified) qualifiedCount++;

    const rewardVal = parseRewardNumber(r.rewardAmount) || 10000;
    totalProjectedReward += rewardVal;
    if (isQualified) {
      totalQualifiedReward += rewardVal;
      if (r.isPaid) paidReward += rewardVal;
    }

    const cleanPhone = r.referrerPhone.replace(/\D/g, "");
    const refKey = cleanPhone || r.referrerName.trim().toLowerCase();
    const existing = refMap.get(refKey) || {
      referrerKey: refKey,
      referrerName: r.referrerName,
      referrerPhone: r.referrerPhone,
      workHub: r.workHub,
      totalReferred: 0,
      eligibleDocs: 0,
      qualifiedCount: 0,
      projectedReward: 0,
      qualifiedReward: 0,
      paidReward: 0,
      unpaidReward: 0,
    };
    existing.totalReferred += 1;
    if (hasDocs) existing.eligibleDocs += 1;
    existing.projectedReward += rewardVal;
    if (isQualified) {
      existing.qualifiedCount += 1;
      existing.qualifiedReward += rewardVal;
      if (r.isPaid) existing.paidReward += rewardVal;
    }
    existing.unpaidReward = existing.qualifiedReward - existing.paidReward;
    refMap.set(refKey, existing);

    const hubName = r.workHub || "Chưa xác định";
    const hStat = hubMap.get(hubName) || { count: 0, qualified: 0 };
    hStat.count += 1;
    if (isQualified) hStat.qualified += 1;
    hubMap.set(hubName, hStat);

    const shiftName = r.preferredShift || "Khác";
    shiftMap.set(shiftName, (shiftMap.get(shiftName) || 0) + 1);
  }

  const byReferrer = Array.from(refMap.values()).sort(
    (a, b) => b.totalReferred - a.totalReferred,
  );

  const byHub = Array.from(hubMap.entries())
    .map(([name, st]) => ({ name, count: st.count, qualified: st.qualified }))
    .sort((a, b) => b.count - a.count);

  const byShift = Array.from(shiftMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  return {
    totalReferrals: rows.length,
    eligibleDocsCount,
    scheduledCount,
    qualifiedCount,
    totalProjectedReward,
    totalQualifiedReward,
    paidReward,
    unpaidReward: totalQualifiedReward - paidReward,
    availableHubs,
    byReferrer,
    byHub,
    byShift,
    rows,
  };
}
