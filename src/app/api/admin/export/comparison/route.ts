import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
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

    const apps = await getApplicationsFromSheet();
    const report = buildComparisonReport(apps, {
      fromA,
      toA,
      fromB,
      toB,
      location,
      days: 30,
    });

    const labelA =
      report.fromA === report.toA ? report.fromA : `${report.fromA} -> ${report.toA}`;
    const labelB =
      report.fromB === report.toB ? report.fromB : `${report.fromB} -> ${report.toB}`;

    const workbook = new ExcelJS.Workbook();

    // Sheet 1: KPI Comparison
    const summarySheet = workbook.addWorksheet("So sanh Tong quan");
    summarySheet.columns = [
      { header: "Chỉ số tuyển dụng", key: "metric", width: 34 },
      { header: `Kỳ A (${labelA})`, key: "valA", width: 24 },
      { header: `Kỳ B (${labelB})`, key: "valB", width: 24 },
      { header: "Chênh lệch (A - B)", key: "diff", width: 20 },
    ];
    summarySheet.getRow(1).font = { bold: true };
    const kpiRows = [
      {
        metric: "Tổng hồ sơ ứng tuyển",
        valA: report.periodA.total,
        valB: report.periodB.total,
        diff: report.periodA.total - report.periodB.total,
      },
      {
        metric: "Hồ sơ mới / Đã nhận",
        valA: report.periodA.newOrReceived,
        valB: report.periodB.newOrReceived,
        diff: report.periodA.newOrReceived - report.periodB.newOrReceived,
      },
      {
        metric: "Đã liên hệ / Phỏng vấn",
        valA: report.periodA.contactedOrInterview,
        valB: report.periodB.contactedOrInterview,
        diff:
          report.periodA.contactedOrInterview -
          report.periodB.contactedOrInterview,
      },
      {
        metric: "Đạt / Chờ & Đã nhận việc",
        valA: report.periodA.passedOrHired,
        valB: report.periodB.passedOrHired,
        diff: report.periodA.passedOrHired - report.periodB.passedOrHired,
      },
      {
        metric: "Chưa phù hợp / Không đến / Hủy",
        valA: report.periodA.failedOrNoShow,
        valB: report.periodB.failedOrNoShow,
        diff: report.periodA.failedOrNoShow - report.periodB.failedOrNoShow,
      },
      {
        metric: "Tỷ lệ Đạt / Nhận việc (%)",
        valA: `${report.periodA.conversionRate}%`,
        valB: `${report.periodB.conversionRate}%`,
        diff: `${(report.periodA.conversionRate - report.periodB.conversionRate).toFixed(1)}%`,
      },
    ];
    kpiRows.forEach((r) => summarySheet.addRow(r));

    // Sheet 2: Location comparison
    const locSheet = workbook.addWorksheet("Theo Khu vuc");
    locSheet.columns = [
      { header: "Khu vực / Kho", key: "name", width: 45 },
      { header: `Kỳ A (${labelA})`, key: "countA", width: 22 },
      { header: `Kỳ B (${labelB})`, key: "countB", width: 22 },
      { header: "Chênh lệch", key: "diff", width: 15 },
    ];
    locSheet.getRow(1).font = { bold: true };
    report.locationComparison.forEach((r) => locSheet.addRow(r));

    // Sheet 3: Daily Trend (30 days)
    const dailySheet = workbook.addWorksheet("Theo tung ngay (30 ngay)");
    dailySheet.columns = [
      { header: "Ngày", key: "date", width: 15 },
      { header: "Tổng hồ sơ", key: "total", width: 15 },
      { header: "Đã liên hệ / PV", key: "contacted", width: 18 },
      { header: "Đạt / Nhận việc", key: "passedOrHired", width: 18 },
      { header: "Chưa phù hợp / Hủy", key: "failed", width: 18 },
    ];
    dailySheet.getRow(1).font = { bold: true };
    report.dailyTrend.forEach((d) => dailySheet.addRow(d));

    const buffer = await workbook.xlsx.writeBuffer();
    return new NextResponse(buffer, {
      headers: {
        "Content-Disposition": `attachment; filename="AGARI_So_Sanh_Tuyen_Dung_${report.fromA}_vs_${report.fromB}.xlsx"`,
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      },
    });
  } catch (error) {
    console.error("Export comparison error:", error);
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }
}
