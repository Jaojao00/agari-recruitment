import { google } from "googleapis";

const SCOPES = ["https://www.googleapis.com/auth/spreadsheets"];
const REFERRALS_TAB_TITLE = "Giới thiệu nhân sự";

const HEADERS = [
  "Dấu thời gian",
  "Mã giới thiệu",
  "Họ tên người giới thiệu",
  "SĐT người giới thiệu",
  "Kho / Hub đang làm việc",
  "Họ tên bạn mới",
  "SĐT bạn mới",
  "Năm sinh bạn mới",
  "CCCD gốc & VNeID Mức 2",
  "Ca làm việc đăng ký",
  "Ngày dự kiến đi làm",
  "Xác nhận quy định",
  "Trạng thái liên hệ",
  "Số ca hoàn thành",
  "Mức thưởng",
  "Đã chi trả",
];

function getPrivateKey() {
  const privateKey = process.env.GOOGLE_PRIVATE_KEY?.trim()
    .replace(/^"|"$/g, "")
    .replace(/\\r\\n/g, "\n")
    .replace(/\\n/g, "\n");
  if (!privateKey) {
    throw new Error("Missing GOOGLE_PRIVATE_KEY environment variable");
  }
  return privateKey;
}

function getSheetsClient() {
  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim(),
      private_key: getPrivateKey(),
    },
    scopes: SCOPES,
  });
  return google.sheets({ version: "v4", auth });
}

function getSpreadsheetId() {
  const id = (process.env.GOOGLE_SHEETS_ID ?? "").trim().replace(/^"|"$/g, "");
  if (!id) throw new Error("Missing GOOGLE_SHEETS_ID environment variable");
  return id;
}

export interface ReferralRecord {
  rowNumber: number;
  timestamp: string;
  referralId: string;
  referrerName: string;
  referrerPhone: string;
  workHub: string;
  candidateName: string;
  candidatePhone: string;
  candidateBirthYear: string;
  hasIdAndVneid: string;
  preferredShift: string;
  expectedStartDate: string;
  confirmedRules: string;
  contactStatus: string;
  completedShifts: number;
  rewardAmount: string;
  isPaid: boolean;
}

async function ensureReferralsSheet(): Promise<string> {
  const sheets = getSheetsClient();
  const spreadsheetId = getSpreadsheetId();
  const meta = await sheets.spreadsheets.get({ spreadsheetId });
  const existing = meta.data.sheets?.find(
    (s) => s.properties?.title?.trim() === REFERRALS_TAB_TITLE,
  );

  if (!existing) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: [{ addSheet: { properties: { title: REFERRALS_TAB_TITLE } } }],
      },
    });
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `'${REFERRALS_TAB_TITLE}'!A1:P1`,
      valueInputOption: "USER_ENTERED",
      requestBody: { values: [HEADERS] },
    });
  } else {
    const headerRes = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `'${REFERRALS_TAB_TITLE}'!A1:P1`,
    });
    if (!headerRes.data.values || headerRes.data.values.length === 0) {
      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range: `'${REFERRALS_TAB_TITLE}'!A1:P1`,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: [HEADERS] },
      });
    }
  }
  return REFERRALS_TAB_TITLE;
}

export async function getReferralsFromSheet(): Promise<ReferralRecord[]> {
  const tab = await ensureReferralsSheet();
  const sheets = getSheetsClient();
  const spreadsheetId = getSpreadsheetId();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `'${tab}'!A2:P`,
  });
  const rows = res.data.values || [];
  return rows
    .map((row, idx) => ({
      rowNumber: idx + 2,
      timestamp: String(row[0] || ""),
      referralId: String(row[1] || ""),
      referrerName: String(row[2] || ""),
      referrerPhone: String(row[3] || ""),
      workHub: String(row[4] || ""),
      candidateName: String(row[5] || ""),
      candidatePhone: String(row[6] || ""),
      candidateBirthYear: String(row[7] || ""),
      hasIdAndVneid: String(row[8] || ""),
      preferredShift: String(row[9] || ""),
      expectedStartDate: String(row[10] || ""),
      confirmedRules: String(row[11] || ""),
      contactStatus: String(row[12] || "Mới gửi"),
      completedShifts: Number(row[13] || 0) || 0,
      rewardAmount: String(row[14] || "10.000đ"),
      isPaid: String(row[15] || "").toLowerCase() === "đã chi trả" || row[15] === "TRUE",
    }))
    .reverse();
}

export async function addReferralToSheet(input: {
  referrerName: string;
  referrerPhone: string;
  workHub: string;
  candidateName: string;
  candidatePhone: string;
  candidateBirthYear: string;
  hasIdAndVneid: string;
  preferredShift: string;
  expectedStartDate: string;
}): Promise<ReferralRecord> {
  const tab = await ensureReferralsSheet();
  const existing = await getReferralsFromSheet();

  const cleanRefPhone = input.referrerPhone.replace(/\D/g, "");
  const priorCount = existing.filter(
    (r) => r.referrerPhone.replace(/\D/g, "") === cleanRefPhone,
  ).length;
  // 1-2 referrals: 10.000đ, from 3rd referral onward: 20.000đ
  const rewardAmount = priorCount >= 2 ? "20.000đ" : "10.000đ";

  const now = new Date();
  const timestamp = now.toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour12: false,
  });
  const referralId = `GT-${now.getFullYear()}-${String(existing.length + 1).padStart(4, "0")}`;

  const rowValues = [
    timestamp,
    referralId,
    input.referrerName.trim(),
    `'${input.referrerPhone.trim()}`,
    input.workHub.trim(),
    input.candidateName.trim(),
    `'${input.candidatePhone.trim()}`,
    input.candidateBirthYear.trim(),
    input.hasIdAndVneid.trim(),
    input.preferredShift.trim(),
    input.expectedStartDate.trim(),
    "Đã xác nhận quy định",
    "Mới gửi",
    0,
    rewardAmount,
    "Chưa chi trả",
  ];

  const sheets = getSheetsClient();
  const spreadsheetId = getSpreadsheetId();
  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: `'${tab}'!A:P`,
    valueInputOption: "USER_ENTERED",
    requestBody: { values: [rowValues] },
  });

  return {
    rowNumber: existing.length + 2,
    timestamp,
    referralId,
    referrerName: input.referrerName.trim(),
    referrerPhone: input.referrerPhone.trim(),
    workHub: input.workHub.trim(),
    candidateName: input.candidateName.trim(),
    candidatePhone: input.candidatePhone.trim(),
    candidateBirthYear: input.candidateBirthYear.trim(),
    hasIdAndVneid: input.hasIdAndVneid.trim(),
    preferredShift: input.preferredShift.trim(),
    expectedStartDate: input.expectedStartDate.trim(),
    confirmedRules: "Đã xác nhận quy định",
    contactStatus: "Mới gửi",
    completedShifts: 0,
    rewardAmount,
    isPaid: false,
  };
}

export async function updateReferralInSheet(params: {
  rowNumber: number;
  contactStatus: string;
  completedShifts: number;
  rewardAmount: string;
  isPaid: boolean;
}) {
  const tab = await ensureReferralsSheet();
  const sheets = getSheetsClient();
  const spreadsheetId = getSpreadsheetId();
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `'${tab}'!M${params.rowNumber}:P${params.rowNumber}`,
    valueInputOption: "USER_ENTERED",
    requestBody: {
      values: [
        [
          params.contactStatus,
          params.completedShifts,
          params.rewardAmount,
          params.isPaid ? "Đã chi trả" : "Chưa chi trả",
        ],
      ],
    },
  });
}
