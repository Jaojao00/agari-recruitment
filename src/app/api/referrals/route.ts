import { NextResponse } from "next/server";
import { addReferralToSheet } from "@/lib/google-sheets/referrals";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const required = [
      "referrerName",
      "referrerPhone",
      "workHub",
      "candidateName",
      "candidatePhone",
      "candidateBirthYear",
      "hasIdAndVneid",
      "preferredShift",
      "expectedStartDate",
    ];
    for (const key of required) {
      if (!String(body[key] || "").trim()) {
        return NextResponse.json(
          { error: "Vui lòng điền đầy đủ tất cả thông tin bắt buộc." },
          { status: 400 },
        );
      }
    }
    if (!body.confirmedRules) {
      return NextResponse.json(
        { error: "Vui lòng xác nhận đồng ý với quy định thưởng." },
        { status: 400 },
      );
    }

    const referral = await addReferralToSheet({
      referrerName: String(body.referrerName),
      referrerPhone: String(body.referrerPhone),
      workHub: String(body.workHub),
      candidateName: String(body.candidateName),
      candidatePhone: String(body.candidatePhone),
      candidateBirthYear: String(body.candidateBirthYear),
      hasIdAndVneid: String(body.hasIdAndVneid),
      preferredShift: String(body.preferredShift),
      expectedStartDate: String(body.expectedStartDate),
    });

    return NextResponse.json({ success: true, referral }, { status: 201 });
  } catch (error) {
    console.error("POST /api/referrals error:", error);
    return NextResponse.json(
      { error: "Không thể gửi biểu mẫu lúc này. Vui lòng thử lại." },
      { status: 500 },
    );
  }
}
