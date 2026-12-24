import { NextResponse } from "next/server";
import {
  getReferralsFromSheet,
  updateReferralInSheet,
} from "@/lib/google-sheets/referrals";

export async function GET() {
  try {
    const data = await getReferralsFromSheet();
    return NextResponse.json({ data });
  } catch (error) {
    console.error("GET /api/admin/referrals error:", error);
    return NextResponse.json(
      { error: "Không thể tải danh sách giới thiệu." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const rowNumber = Number(body.rowNumber);
    if (!rowNumber || rowNumber < 2) {
      return NextResponse.json({ error: "Invalid rowNumber" }, { status: 400 });
    }
    await updateReferralInSheet({
      rowNumber,
      contactStatus: String(body.contactStatus || "Mới gửi"),
      completedShifts: Number(body.completedShifts || 0),
      rewardAmount: String(body.rewardAmount || "10.000đ"),
      isPaid: Boolean(body.isPaid),
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("PATCH /api/admin/referrals error:", error);
    return NextResponse.json(
      { error: "Không thể cập nhật dữ liệu giới thiệu." },
      { status: 500 },
    );
  }
}
