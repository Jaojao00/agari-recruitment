import { NextResponse } from "next/server";
import { getApplicationsFromSheet } from "@/lib/google-sheets";
import { buildComparisonReport } from "@/lib/analytics/recruitment-comparison";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const fromA = searchParams.get("fromA") || undefined;
    const toA = searchParams.get("toA") || undefined;
    const fromB = searchParams.get("fromB") || undefined;
    const toB = searchParams.get("toB") || undefined;
    const location = searchParams.get("location") || "ALL";
    const days = parseInt(searchParams.get("days") || "14", 10);

    const apps = await getApplicationsFromSheet();
    const report = buildComparisonReport(apps, {
      fromA,
      toA,
      fromB,
      toB,
      location,
      days: Number.isNaN(days) ? 14 : days,
    });

    return NextResponse.json(report);
  } catch (error) {
    console.error("GET /api/admin/reports/comparison error:", error);
    return NextResponse.json(
      { error: "Không thể tạo báo cáo so sánh theo ngày." },
      { status: 500 },
    );
  }
}
