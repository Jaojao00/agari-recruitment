import { NextResponse } from "next/server";
import { getReferralsFromSheet } from "@/lib/google-sheets/referrals";
import { buildReferralReport } from "@/lib/analytics/referral-report";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const hub = searchParams.get("hub") || "ALL";
    const rows = await getReferralsFromSheet();
    const report = buildReferralReport(rows, hub);
    return NextResponse.json(report);
  } catch (error) {
    console.error("GET /api/admin/reports/referrals error:", error);
    return NextResponse.json(
      { error: "Không thể tải báo cáo giới thiệu nhân sự." },
      { status: 500 },
    );
  }
}
