import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { getReferralsFromSheet } from "@/lib/google-sheets/referrals";
import { buildReferralReport } from "@/lib/analytics/referral-report";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const hub = searchParams.get("hub") || "ALL";
    const rows = await getReferralsFromSheet();
    const report = buildReferralReport(rows, hub);

    const workbook = new ExcelJS.Workbook();

    // Sheet 1: Summary by Referrer
    const summarySheet = workbook.addWorksheet("Tong hop Nguoi gioi thieu");
    summarySheet.columns = [
      { header: "Người giới thiệu", key: "referrerName", width: 28 },
      { header: "SĐT Zalo", key: "referrerPhone", width: 16 },
      { header: "Kho / Hub", key: "workHub", width: 32 },
      { header: "Tổng bạn đã GT", key: "totalReferred", width: 16 },
      { header: "Đủ CCCD & VNeID", key: "eligibleDocs", width: 18 },
      { header: "Đủ 03 ca hợp lệ", key: "qualifiedCount", width: 18 },
      { header: "Thưởng dự kiến tối đa (VNĐ)", key: "projectedReward", width: 24 },
      { header: "Thưởng đã chốt đủ 3 ca (VNĐ)", key: "qualifiedReward", width: 26 },
      { header: "Đã chi trả (VNĐ)", key: "paidReward", width: 20 },
      { header: "Còn phải trả (VNĐ)", key: "unpaidReward", width: 20 },
    ];
    summarySheet.getRow(1).font = { bold: true };
    report.byReferrer.forEach((r) => {
      summarySheet.addRow({
        ...r,
        referrerPhone: `'${r.referrerPhone}`,
      });
    });

    // Sheet 2: Detailed Referrals with Timestamp
    const detailSheet = workbook.addWorksheet("Chi tiet Doi soat");
    detailSheet.columns = [
      { header: "Mã GT", key: "referralId", width: 16 },
      { header: "Dấu thời gian (Timestamp)", key: "timestamp", width: 22 },
      { header: "Người giới thiệu", key: "referrerName", width: 26 },
      { header: "SĐT Người GT", key: "referrerPhone", width: 16 },
      { header: "Kho / Hub", key: "workHub", width: 30 },
      { header: "Bạn mới được GT", key: "candidateName", width: 24 },
      { header: "SĐT Bạn mới", key: "candidatePhone", width: 16 },
      { header: "CCCD & VNeID", key: "hasIdAndVneid", width: 28 },
      { header: "Ca đăng ký", key: "preferredShift", width: 26 },
      { header: "Ngày dự kiến", key: "expectedStartDate", width: 15 },
      { header: "Trạng thái liên hệ", key: "contactStatus", width: 18 },
      { header: "Số ca hoàn thành", key: "completedShifts", width: 16 },
      { header: "Mức thưởng", key: "rewardAmount", width: 14 },
      { header: "Chi trả", key: "paidLabel", width: 16 },
    ];
    detailSheet.getRow(1).font = { bold: true };
    report.rows.forEach((r) => {
      detailSheet.addRow({
        referralId: r.referralId,
        timestamp: r.timestamp,
        referrerName: r.referrerName,
        referrerPhone: `'${r.referrerPhone}`,
        workHub: r.workHub,
        candidateName: r.candidateName,
        candidatePhone: `'${r.candidatePhone}`,
        hasIdAndVneid: r.hasIdAndVneid,
        preferredShift: r.preferredShift,
        expectedStartDate: r.expectedStartDate,
        contactStatus: r.contactStatus,
        completedShifts: r.completedShifts,
        rewardAmount: r.rewardAmount,
        paidLabel: r.isPaid ? "Đã chi trả" : "Chưa chi trả",
      });
    });

    const buffer = await workbook.xlsx.writeBuffer();
    return new NextResponse(buffer, {
      headers: {
        "Content-Disposition": `attachment; filename="AGARI_Bao_Cao_Gioi_Thieu_${new Date().toISOString().split("T")[0]}.xlsx"`,
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      },
    });
  } catch (error) {
    console.error("Export referrals error:", error);
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }
}
