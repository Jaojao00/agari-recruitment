"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Gift,
  Users,
  UserPlus,
  ShieldCheck,
  Phone,
  Loader2,
  Copy,
  Check,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const WORK_HUB_OPTIONS = [
  "Kho KCN Bình Minh (SW SOC Vĩnh Long)",
  "Kho Bến Cát (Bình Dương)",
  "Kho SPX TP.HCM (Bình Tân / Tân Phú / Hub)",
  "Khác...",
];

const SHIFT_OPTIONS = [
  "Ca 1 (06:00 – 15:00)",
  "Ca 2 (13:00 – 22:00)",
  "Ca 3 (22:00 – 06:00) — Ưu tiên",
  "Ca ngắn (18:00 – 22:00 / 06:00 – 11:00 / 15:00 – 19:00)",
  "Mục khác...",
];

export default function ReferralFormPage() {
  const [referrerName, setReferrerName] = useState("");
  const [referrerPhone, setReferrerPhone] = useState("");
  const [workHub, setWorkHub] = useState(WORK_HUB_OPTIONS[0]);
  const [customWorkHub, setCustomWorkHub] = useState("");

  const [candidateName, setCandidateName] = useState("");
  const [candidatePhone, setCandidatePhone] = useState("");
  const [candidateBirthYear, setCandidateBirthYear] = useState("");
  const [hasIdAndVneid, setHasIdAndVneid] = useState(
    "Đã có đủ CCCD gốc và VNeID Mức 2",
  );
  const [preferredShift, setPreferredShift] = useState(SHIFT_OPTIONS[0]);
  const [customShift, setCustomShift] = useState("");
  const [expectedStartDate, setExpectedStartDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [confirmedRules, setConfirmedRules] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [copiedSyntax, setCopiedSyntax] = useState(false);
  const [submittedInfo, setSubmittedInfo] = useState<{
    referralId: string;
    timestamp: string;
    rewardAmount: string;
    referrerName: string;
    candidateName: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const finalHub =
      workHub === "Khác..." ? customWorkHub.trim() : workHub;
    const finalShift =
      preferredShift === "Mục khác..." ? customShift.trim() : preferredShift;

    if (!finalHub) {
      setError("Vui lòng nhập tên Kho / Hub bạn đang làm việc.");
      return;
    }
    if (!finalShift) {
      setError("Vui lòng nhập ca làm việc bạn mới muốn đăng ký.");
      return;
    }
    if (!confirmedRules) {
      setError("Vui lòng tích chọn xác nhận quy định & điều kiện nhận thưởng.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/referrals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          referrerName,
          referrerPhone,
          workHub: finalHub,
          candidateName,
          candidatePhone,
          candidateBirthYear,
          hasIdAndVneid,
          preferredShift: finalShift,
          expectedStartDate,
          confirmedRules,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Không thể gửi biểu mẫu. Vui lòng thử lại.");
        return;
      }
      setSubmittedInfo({
        referralId: json.referral.referralId,
        timestamp: json.referral.timestamp,
        rewardAmount: json.referral.rewardAmount,
        referrerName: json.referral.referrerName,
        candidateName: json.referral.candidateName,
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setError("Có lỗi kết nối mạng. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setCandidateName("");
    setCandidatePhone("");
    setCandidateBirthYear("");
    setConfirmedRules(false);
    setSubmittedInfo(null);
    setError("");
  };

  if (submittedInfo) {
    const zaloSyntax = `Em là ${submittedInfo.candidateName}, được ${submittedInfo.referrerName} giới thiệu đi làm`;
    return (
      <div className="min-h-screen bg-[#fff8f5] py-8 px-4 flex items-center justify-center">
        <div className="max-w-lg w-full bg-white rounded-3xl shadow-lg border-t-8 border-t-[#D90000] p-6 sm:p-8 space-y-5">
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="w-16 h-16 rounded-full bg-green-100 text-green-600 flex items-center justify-center">
              <CheckCircle2 size={36} />
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-gray-900">
              ✅ Đã ghi nhận thông tin giới thiệu thành công!
            </h1>
            <div className="inline-flex flex-wrap justify-center gap-2 text-xs font-bold">
              <span className="px-3 py-1 rounded-full bg-red-50 text-red-700 border border-red-200">
                Mã: {submittedInfo.referralId}
              </span>
              <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700">
                Lưu lúc: {submittedInfo.timestamp}
              </span>
              <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-900">
                Mức thưởng dự kiến: {submittedInfo.rewardAmount}
              </span>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm text-slate-700 space-y-3 leading-relaxed">
            <p>
              Cảm ơn bạn đã giới thiệu đồng đội cho kho! Bạn hãy nhắc bạn mới kết bạn/nhắn tin Zalo cho{" "}
              <strong className="text-red-700">Tài (0586.482.344)</strong> với cú pháp:
            </p>
            <div className="bg-white border border-dashed border-red-300 rounded-xl p-3 flex items-center justify-between gap-2">
              <span className="font-semibold text-gray-900 text-xs sm:text-sm">
                &ldquo;{zaloSyntax}&rdquo;
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(zaloSyntax);
                  setCopiedSyntax(true);
                  setTimeout(() => setCopiedSyntax(false), 2000);
                }}
                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold"
              >
                {copiedSyntax ? <Check size={14} /> : <Copy size={14} />}
                {copiedSyntax ? "Đã chép" : "Chép"}
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Hệ thống đã tự động lưu Dấu thời gian gửi Form vào Google Sheet để đối soát minh bạch 100%.
            </p>
          </div>

          <div className="space-y-2.5">
            <a
              href="https://zalo.me/0586482344"
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm transition"
            >
              <Phone size={17} /> NHẮN ZALO TÀI (0586.482.344) NGAY
            </a>
            <button
              type="button"
              onClick={handleReset}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold text-sm transition"
            >
              <RotateCcw size={16} /> Gửi câu trả lời khác (Giới thiệu thêm bạn)
            </button>
            <Link
              href="/"
              className="flex h-11 w-full items-center justify-center rounded-full border border-slate-300 text-slate-700 hover:bg-slate-50 font-semibold text-sm transition"
            >
              Về trang chủ AGARI
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fff8f5] pb-16 text-slate-900">
      <header className="bg-[#D90000] text-white shadow-sm">
        <div className="max-w-3xl mx-auto px-4 py-3.5 flex items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-white/90 hover:text-yellow-300"
          >
            <ArrowLeft size={16} /> Trang chủ AGARI
          </Link>
          <span className="text-xs sm:text-sm font-black uppercase tracking-wide text-yellow-300">
            CHƯƠNG TRÌNH GIỚI THIỆU NHÂN SỰ
          </span>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 pt-6 space-y-5">
        {/* TIÊU ĐỀ & MÔ TẢ FORM */}
        <section className="bg-white rounded-2xl shadow-sm border border-red-100 border-t-8 border-t-[#D90000] p-5 sm:p-7 space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-yellow-400 text-red-950 text-xs font-black uppercase">
            <Gift size={14} /> Thưởng nóng cộng thẳng lương tuần
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-gray-900 leading-snug">
            [AGARI] ĐĂNG KÝ GIỚI THIỆU BẠN BÈ ĐI LÀM – NHẬN THƯỞNG NÓNG VÀO LƯƠNG TUẦN
          </h1>
          <p className="text-sm text-gray-600 leading-relaxed">
            Chào anh chị em nhân sự! Đây là biểu mẫu ghi nhận danh sách giới thiệu bạn bè/người thân vào làm việc tại kho.
          </p>

          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-1.5 text-sm">
            <p className="font-bold text-amber-950">
              💰 MỨC THƯỞNG CỘNG THẲNG VÀO LƯƠNG TUẦN:
            </p>
            <p className="text-amber-900">
              • Giới thiệu <strong>1 – 2 bạn đầu tiên</strong>: <strong className="text-red-700">+10.000đ / bạn</strong>
            </p>
            <p className="text-amber-900">
              • Từ <strong>bạn thứ 3 trở đi</strong>: <strong className="text-red-700">+20.000đ / bạn</strong>{" "}
              <span className="text-xs text-amber-800">(Ví dụ: Rủ 4 bạn nhận 60k | Rủ 5 bạn nhận 80k)</span>
            </p>
          </div>

          <div className="bg-red-50 border border-red-200 rounded-xl p-4 space-y-1.5 text-xs sm:text-sm text-red-950">
            <p className="font-bold text-red-800">
              ⚠️ QUY ĐỊNH BẮT BUỘC ĐỂ ĐƯỢC TÍNH THƯỞNG:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-slate-700">
              <li>
                <strong>Bắt buộc điền Form TRƯỚC KHI bạn mới vào làm ca đầu tiên</strong> (Hệ thống tự động lưu ngày giờ gửi Form để làm bằng chứng đối soát).
              </li>
              <li>
                Bạn mới phải có <strong>CCCD gốc + VNeID mức 2</strong> và đi làm hoàn thành đủ <strong>03 ca hợp lệ</strong> (không bỏ ca, không chấm ra sớm, không vi phạm nội quy).
              </li>
              <li>
                Tiền thưởng cộng trực tiếp vào kỳ lương <strong>Thứ 6 hàng tuần</strong> của người giới thiệu.
              </li>
            </ul>
            <p className="pt-1 font-semibold text-red-700">
              📞 Hỗ trợ nhanh qua Zalo: 0586.482.344 (Tài)
            </p>
          </div>
        </section>

        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="p-4 rounded-xl bg-red-100 border border-red-300 text-red-800 text-sm font-semibold">
              ⚠️ {error}
            </div>
          )}

          {/* PHẦN 1: THÔNG TIN NGƯỜI GIỚI THIỆU */}
          <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 sm:p-7 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-base sm:text-lg font-black text-gray-900 flex items-center gap-2">
                <Users size={18} className="text-[#D90000]" />
                PHẦN 1: THÔNG TIN NGƯỜI GIỚI THIỆU
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Xác định đúng người để cộng tiền vào bảng lương Thứ 6
              </p>
            </div>

            <div className="space-y-1.5">
              <Label className="font-bold text-sm">
                1. Họ và tên của bạn (Người giới thiệu) <span className="text-red-600">*</span>
              </Label>
              <p className="text-xs text-slate-500">
                Ghi có dấu, đúng như tên trên CCCD/bảng lương.
              </p>
              <Input
                required
                value={referrerName}
                onChange={(e) => setReferrerName(e.target.value)}
                placeholder="VD: Nguyễn Văn A"
                className="h-11"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="font-bold text-sm">
                2. Số điện thoại (Zalo) của bạn <span className="text-red-600">*</span>
              </Label>
              <Input
                required
                type="tel"
                value={referrerPhone}
                onChange={(e) => setReferrerPhone(e.target.value)}
                placeholder="VD: 0901234567"
                className="h-11"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="font-bold text-sm">
                3. Kho / Hub bạn đang làm việc <span className="text-red-600">*</span>
              </Label>
              <select
                value={workHub}
                onChange={(e) => setWorkHub(e.target.value)}
                className="w-full h-11 px-3 rounded-md border border-input bg-background text-sm font-medium"
              >
                {WORK_HUB_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              {workHub === "Khác..." && (
                <Input
                  required
                  value={customWorkHub}
                  onChange={(e) => setCustomWorkHub(e.target.value)}
                  placeholder="Nhập tên Kho / Hub bạn đang làm..."
                  className="h-11 mt-2"
                />
              )}
            </div>
          </section>

          {/* PHẦN 2: THÔNG TIN BẠN MỚI ĐƯỢC GIỚI THIỆU */}
          <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 sm:p-7 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-base sm:text-lg font-black text-gray-900 flex items-center gap-2">
                <UserPlus size={18} className="text-[#D90000]" />
                PHẦN 2: THÔNG TIN BẠN MỚI ĐƯỢC GIỚI THIỆU
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Lọc nhanh điều kiện đầu vào và chốt lịch ca đầu tiên
              </p>
            </div>

            <div className="space-y-1.5">
              <Label className="font-bold text-sm">
                4. Họ và tên bạn mới được giới thiệu <span className="text-red-600">*</span>
              </Label>
              <Input
                required
                value={candidateName}
                onChange={(e) => setCandidateName(e.target.value)}
                placeholder="Nhập họ tên bạn mới"
                className="h-11"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="font-bold text-sm">
                5. Số điện thoại (Zalo) của bạn mới <span className="text-red-600">*</span>
              </Label>
              <p className="text-xs text-slate-500">
                Đảm bảo số có dùng Zalo để Tài nhắn tin gửi lịch làm việc.
              </p>
              <Input
                required
                type="tel"
                value={candidatePhone}
                onChange={(e) => setCandidatePhone(e.target.value)}
                placeholder="VD: 0987654321"
                className="h-11"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="font-bold text-sm">
                6. Năm sinh của bạn mới <span className="text-red-600">*</span>
              </Label>
              <p className="text-xs text-slate-500">
                Yêu cầu độ tuổi từ 18 – 35 tuổi (hoặc 40 tuổi tùy kho).
              </p>
              <Input
                required
                type="number"
                min={1975}
                max={2009}
                value={candidateBirthYear}
                onChange={(e) => setCandidateBirthYear(e.target.value)}
                placeholder="VD: 2003"
                className="h-11"
              />
            </div>

            <div className="space-y-2">
              <Label className="font-bold text-sm">
                7. Bạn mới đã có đủ CCCD gốc và VNeID Mức 2 chưa? <span className="text-red-600">*</span>
              </Label>
              <div className="space-y-2">
                {[
                  "Đã có đủ CCCD gốc và VNeID Mức 2",
                  "Chưa có đủ (Lưu ý: Kho bắt buộc có đủ 2 loại mới được vào làm)",
                ].map((opt) => (
                  <label
                    key={opt}
                    className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer text-sm ${
                      hasIdAndVneid === opt
                        ? "border-red-500 bg-red-50 font-semibold text-red-900"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="hasIdAndVneid"
                      checked={hasIdAndVneid === opt}
                      onChange={() => setHasIdAndVneid(opt)}
                      className="accent-[#D90000]"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label className="font-bold text-sm">
                8. Ca làm việc bạn mới muốn đăng ký <span className="text-red-600">*</span>
              </Label>
              <div className="space-y-2">
                {SHIFT_OPTIONS.map((opt) => (
                  <label
                    key={opt}
                    className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer text-sm ${
                      preferredShift === opt
                        ? "border-red-500 bg-red-50 font-semibold text-red-900"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="preferredShift"
                      checked={preferredShift === opt}
                      onChange={() => setPreferredShift(opt)}
                      className="accent-[#D90000]"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
                {preferredShift === "Mục khác..." && (
                  <Input
                    required
                    value={customShift}
                    onChange={(e) => setCustomShift(e.target.value)}
                    placeholder="Nhập khung giờ ca làm việc khác..."
                    className="h-11 mt-1"
                  />
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="font-bold text-sm">
                9. Ngày dự kiến bạn mới có thể đi làm ca đầu tiên <span className="text-red-600">*</span>
              </Label>
              <Input
                required
                type="date"
                value={expectedStartDate}
                onChange={(e) => setExpectedStartDate(e.target.value)}
                className="h-11"
              />
            </div>
          </section>

          {/* PHẦN 3: XÁC NHẬN QUY ĐỊNH */}
          <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 sm:p-7 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-base sm:text-lg font-black text-gray-900 flex items-center gap-2">
                <ShieldCheck size={18} className="text-[#D90000]" />
                PHẦN 3: XÁC NHẬN QUY ĐỊNH
              </h2>
            </div>

            <label className="flex items-start gap-3 p-3.5 rounded-xl border border-amber-300 bg-amber-50/70 cursor-pointer text-sm leading-relaxed">
              <input
                type="checkbox"
                checked={confirmedRules}
                onChange={(e) => setConfirmedRules(e.target.checked)}
                className="mt-1 h-4 w-4 accent-[#D90000]"
              />
              <span className="font-medium text-slate-800">
                10. Tôi xác nhận đã điền Form này <strong>TRƯỚC KHI</strong> bạn mới đi làm ca đầu tiên và đồng ý với quy định thưởng (bạn mới hoàn thành đủ 03 ca hợp lệ sẽ được cộng thưởng vào lương Thứ 6). <span className="text-red-600">*</span>
              </span>
            </label>

            <Button
              type="submit"
              disabled={submitting}
              className="w-full h-13 bg-[#D90000] hover:bg-red-800 text-white font-black text-base rounded-full shadow-lg"
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Đang lưu thông tin & Dấu thời gian...
                </>
              ) : (
                "GỬI ĐĂNG KÝ GIỚI THIỆU NGAY"
              )}
            </Button>
          </section>
        </form>
      </main>
    </div>
  );
}
