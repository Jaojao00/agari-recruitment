import { google } from "googleapis";

const SCOPES = ["https://www.googleapis.com/auth/spreadsheets"];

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

function getGoogleAuth() {
  return new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim(),
      private_key: getPrivateKey(),
    },
    scopes: SCOPES,
  });
}

type SheetApplicationFields = {
  applicationId?: string;
  jobId?: string;
  jobTitle?: string;
  workSchedule?: string;
  opsCode?: string;
  fullName?: string;
  dateOfBirth?: string;
  cccd?: string;
  phone?: string;
  email?: string;
  gender?: string;
  preferredLocation?: string;
  permanentAddress?: string;
  education?: string;
  preferredShift?: string;
  availableStartDate?: string;
  appliedAt?: unknown;
  createdAt?: unknown;
  status?: string;
  hiredAt?: unknown;
  expiredAt?: unknown;
  note?: string;
  adminNote?: string;
  updatedAt?: unknown;
  googleSheetRow?: number;
  googleSheetName?: string;
  googleSheetSyncStatus?: string;
};

export type SheetApplication = SheetApplicationFields & {
  id: string;
  applicationId: string;
  status: string;
};

function getSheetsClient() {
  return google.sheets({ version: "v4", auth: getGoogleAuth() });
}

function getSpreadsheetId() {
  const spreadsheetId = (process.env.GOOGLE_SHEETS_ID ?? "")
    .trim()
    .replace(/^GOOGLE_SHEETS_ID=/i, "")
    .replace(/^"|"$/g, "");
  if (!spreadsheetId)
    throw new Error("Missing GOOGLE_SHEETS_ID environment variable");
  return spreadsheetId;
}

async function getDefaultSheetName() {
  const titles = await getSheetTitles();
  const envTab = (process.env.GOOGLE_SHEETS_TAB ?? "").trim().replace(/^"|"$/g, "");
  
  if (envTab && titles.some(s => s.title === envTab)) {
    return envTab;
  }
  
  // Tự động tìm sheet gốc (gid: 0) hoặc sheet đầu tiên nếu không có GOOGLE_SHEETS_TAB hợp lệ
  const defaultSheet = titles.find((s) => s.gid === 0) || titles[0];
  return defaultSheet ? defaultSheet.title : "Trang tính1";
}

let sheetInfoCache: { gid: number; title: string }[] | null = null;

async function getSheetTitles() {
  if (sheetInfoCache) return sheetInfoCache;
  const response = await getSheetsClient().spreadsheets.get({
    spreadsheetId: getSpreadsheetId(),
  });
  sheetInfoCache =
    response.data.sheets?.map((s) => ({
      gid: s.properties?.sheetId || 0,
      title: s.properties?.title || "",
    })) || [];
  return sheetInfoCache;
}

async function getJobSheetName(jobId?: string): Promise<string> {
  const defaultSheetName = await getDefaultSheetName();

  if (jobId === "agari-part-time") {
    const titles = await getSheetTitles();
    const sheet = titles.find((s) => s.gid === 902668352);
    if (sheet) return sheet.title;
  }

  if (jobId === "spx-fulltime" || jobId === "long-thoi-can-tho") {
    const titles = await getSheetTitles();
    const sheet = titles.find((s) => s.gid === 1291225589);
    if (sheet) return sheet.title;
  }
  
  if (jobId === "lap-vo-dong-thap" || jobId === "thot-not-can-tho") {
    const titles = await getSheetTitles();
    const sheet = titles.find((s) => s.gid === 1565664528);
    if (sheet) return sheet.title;
  }

  if (
    jobId === "hcm-fulltime" ||
    jobId === "hcm-binh-tan" ||
    jobId === "hcm-tan-phu" ||
    jobId === "tech-link-quan-7"
  ) {
    return await getOrCreateHcmSheetName();
  }

  return defaultSheetName;
}

const HCM_SHEET_TITLE = "KHU VỰC TP.HCM";

async function getOrCreateHcmSheetName(): Promise<string> {
  const titles = await getSheetTitles();
  const existing = titles.find(
    (s) =>
      s.title.trim().toUpperCase() === HCM_SHEET_TITLE ||
      s.title.trim().toUpperCase() === "KV TP.HCM" ||
      s.title.trim().toUpperCase() === "TP.HCM",
  );
  if (existing) return existing.title;

  try {
    const sheets = getSheetsClient();
    const spreadsheetId = getSpreadsheetId();
    const addRes = await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: [
          {
            addSheet: {
              properties: {
                title: HCM_SHEET_TITLE,
              },
            },
          },
        ],
      },
    });
    const newSheetId =
      addRes.data.replies?.[0]?.addSheet?.properties?.sheetId || 0;
    const newTitle =
      addRes.data.replies?.[0]?.addSheet?.properties?.title || HCM_SHEET_TITLE;

    // Add standard headers to the newly created sheet
    const headers = [
      "Mã hồ sơ",
      "Họ và tên",
      "Ngày sinh",
      "Số CCCD",
      "Số điện thoại",
      "Giới tính",
      "Mã Ops",
      "Khu vực ứng tuyển",
      "Địa chỉ",
      "Học vấn",
      "Kinh nghiệm",
      "Ngày có thể nhận việc",
      "Ngày ứng tuyển",
      "Trạng thái",
      "Ghi chú ứng viên",
      "Ghi chú Admin",
      "Cập nhật lúc",
      "Đồng bộ",
      "Mã công việc",
      "Tên công việc",
      "Ca làm việc",
      "Ngày trúng tuyển",
      "Ngày hết hạn",
    ];
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `'${newTitle}'!A1:W1`,
      valueInputOption: "USER_ENTERED",
      requestBody: { values: [headers] },
    });

    sheetInfoCache = null; // Invalidate cache so subsequent reads see the new tab
    return newTitle;
  } catch (err) {
    console.error("Failed to create HCM sheet tab:", err);
    return await getDefaultSheetName();
  }
}

function formatSheetDate(value: unknown) {
  return value instanceof Date ? value.toISOString() : String(value ?? "");
}

function applicationToRow(application: SheetApplicationFields) {
  return [
    application.applicationId,
    application.fullName,
    application.dateOfBirth,
    application.cccd,
    application.phone,
    application.gender,
    application.opsCode || "",
    application.preferredLocation,
    application.permanentAddress || "",
    application.education,
    application.preferredShift,
    application.availableStartDate,
    formatSheetDate(application.appliedAt || new Date()),
    application.status || "NEW",
    application.note || "",
    application.adminNote || "",
    formatSheetDate(application.updatedAt || new Date()),
    "SUCCESS",
    application.jobId || "warehouse-rotating-shift",
    application.jobTitle || "Nhân viên kho - Ca xoay",
    application.workSchedule || "",
    formatSheetDate(application.hiredAt),
    formatSheetDate(application.expiredAt),
    application.email || "",
  ];
}

async function getNextApplicationRow(sheetName: string) {
  const response = await getSheetsClient().spreadsheets.values.get({
    spreadsheetId: getSpreadsheetId(),
    range: `'${sheetName}'!A1:A`,
  });
  const rows = response.data.values || [];
  let lastApplicationRow = 0;

  rows.forEach((row, index) => {
    if (/^AG-\d{4}-\d{6}$/i.test(String(row[0] ?? "").trim())) {
      lastApplicationRow = index + 1;
    }
  });

  if (lastApplicationRow > 0) return lastApplicationRow + 1;

  const firstHeaderRow = rows.findIndex((row) =>
    /mã hồ sơ|application\s*id/i.test(String(row[0] ?? "").trim()),
  );
  return firstHeaderRow >= 0 ? firstHeaderRow + 2 : 1;
}

function rowToApplication(
  row: string[],
  rowNumber: number,
  sheetName: string,
): SheetApplication {
  return {
    id: `${sheetName}_${rowNumber}`,
    applicationId: row[0] || `SHEET-${rowNumber}`,
    fullName: row[1] || "",
    dateOfBirth: row[2] || "",
    cccd: row[3] || "",
    phone: row[4] || "",
    gender: row[5] || "",
    opsCode: row[6] || "",
    preferredLocation: row[7] || "",
    permanentAddress: row[8] || "",
    education: row[9] || "",
    preferredShift: row[10] || "",
    availableStartDate: row[11] || "",
    appliedAt: row[12] || "",
    createdAt: row[12] || "",
    status: row[13] || "NEW",
    note: row[14] || "",
    adminNote: row[15] || "",
    updatedAt: row[16] || "",
    googleSheetSyncStatus: row[17] || "SUCCESS",
    jobId: row[18] || "warehouse-rotating-shift",
    jobTitle: row[19] || "Nhân viên kho - Ca xoay",
    workSchedule: row[20] || "",
    hiredAt: row[21] || "",
    expiredAt: row[22] || "",
    email: row[23] || "",
    googleSheetRow: rowNumber,
    googleSheetName: sheetName,
  };
}

let applicationsCache: {
  data: SheetApplication[];
  expiresAt: number;
} | null = null;
const APPLICATIONS_CACHE_TTL_MS = 15_000;

export async function getApplicationsFromSheet(
  forceRefresh = false,
): Promise<SheetApplication[]> {
  if (
    !forceRefresh &&
    applicationsCache &&
    Date.now() < applicationsCache.expiresAt
  ) {
    return applicationsCache.data;
  }

  try {
    const defaultSheetName = await getDefaultSheetName();
    const titles = await getSheetTitles();

    const targetSheetNames = new Set<string>();
    if (titles.some((s) => s.title === defaultSheetName)) {
      targetSheetNames.add(defaultSheetName);
    }

    const ptSheet = titles.find((s) => s.gid === 902668352);
    if (ptSheet) targetSheetNames.add(ptSheet.title);

    const ftSheet = titles.find((s) => s.gid === 1291225589);
    if (ftSheet) targetSheetNames.add(ftSheet.title);

    const mkSheet = titles.find((s) => s.gid === 1565664528);
    if (mkSheet) targetSheetNames.add(mkSheet.title);

    const hcmSheet = titles.find(
      (s) =>
        s.title.trim().toUpperCase() === HCM_SHEET_TITLE ||
        s.title.trim().toUpperCase() === "KV TP.HCM" ||
        s.title.trim().toUpperCase() === "TP.HCM",
    );
    if (hcmSheet) {
      targetSheetNames.add(hcmSheet.title);
    } else {
      const hcmSheetName = await getOrCreateHcmSheetName();
      if (hcmSheetName) targetSheetNames.add(hcmSheetName);
    }

    const sheetList = Array.from(targetSheetNames);
    if (sheetList.length === 0) return [];

    // Use a single batchGet API call instead of N separate values.get calls
    const batchRes = await getSheetsClient().spreadsheets.values.batchGet({
      spreadsheetId: getSpreadsheetId(),
      ranges: sheetList.map((sheetTitle) => `'${sheetTitle}'!A1:X`),
    });

    const valueRanges = batchRes.data.valueRanges || [];
    let allApplications: SheetApplication[] = [];

    sheetList.forEach((sheetTitle, idx) => {
      const rows = (valueRanges[idx]?.values as string[][] | undefined) || [];
      const firstCell = String(rows[0]?.[0] ?? "")
        .trim()
        .toLowerCase();
      const hasHeader =
        firstCell === "mã hồ sơ" ||
        firstCell === "applicationid" ||
        firstCell === "application id";
      const dataRows = hasHeader ? rows.slice(1) : rows;
      const firstDataRowNumber = hasHeader ? 2 : 1;

      const sheetApps = dataRows
        .map((row, index) =>
          rowToApplication(row, index + firstDataRowNumber, sheetTitle),
        )
        .filter((application) =>
          /^AG-\d{4}-\d{6}$/i.test(application.applicationId),
        );

      allApplications = allApplications.concat(sheetApps);
    });

    applicationsCache = {
      data: allApplications,
      expiresAt: Date.now() + APPLICATIONS_CACHE_TTL_MS,
    };

    return allApplications;
  } catch (error) {
    console.error("getApplicationsFromSheet error (using fallback cache):", error);
    if (applicationsCache) {
      return applicationsCache.data;
    }
    return [];
  }
}

export async function addApplicationToSheet(
  application: SheetApplicationFields,
) {
  const sheetName = await getJobSheetName(application.jobId);
  const rowNumber = await getNextApplicationRow(sheetName);
  
  await getSheetsClient().spreadsheets.values.update({
    spreadsheetId: getSpreadsheetId(),
    range: `'${sheetName}'!A${rowNumber}:X${rowNumber}`,
    valueInputOption: "USER_ENTERED",
    requestBody: { values: [applicationToRow(application)] },
  });

  const verification = await getSheetsClient().spreadsheets.values.get({
    spreadsheetId: getSpreadsheetId(),
    range: `'${sheetName}'!A${rowNumber}`,
  });
  const savedApplicationId = String(verification.data.values?.[0]?.[0] ?? "");
  if (savedApplicationId !== String(application.applicationId)) {
    throw new Error("Google Sheets không xác nhận được hồ sơ vừa ghi");
  }

  applicationsCache = null;
  return rowNumber;
}

export async function updateApplicationInSheet(
  application: SheetApplicationFields,
) {
  const sheetName = application.googleSheetName || await getJobSheetName(application.jobId);
  const rowNumber = application.googleSheetRow;
  
  if (!rowNumber) {
    throw new Error("Missing rowNumber for update");
  }
  
  await getSheetsClient().spreadsheets.values.update({
    spreadsheetId: getSpreadsheetId(),
    range: `'${sheetName}'!A${rowNumber}:X${rowNumber}`,
    valueInputOption: "USER_ENTERED",
    requestBody: { values: [applicationToRow(application)] },
  });

  applicationsCache = null;
}