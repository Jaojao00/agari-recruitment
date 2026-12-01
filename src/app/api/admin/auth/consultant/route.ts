import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "crypto";
import { getAdminRole } from "@/lib/auth/roles";

const COOKIE_NAME = "agari_consultant_session";
const DEFAULT_CONSULTANT_PASSWORD =
  process.env.CONSULTANT_PASSWORD?.trim() || "AgariTuvan@2026";

interface ConsultantCredential {
  email: string;
  password: string;
  displayName: string;
}

function getConsultantAccounts(): ConsultantCredential[] {
  const defaults: ConsultantCredential[] = [
    {
      email:
        process.env.CONSULTANT_EMAIL?.trim().toLowerCase() || "tuvan@agari.vn",
      password: DEFAULT_CONSULTANT_PASSWORD,
      displayName: "Nhân viên tư vấn 1",
    },
    {
      email: "tuvan2@agari.vn",
      password:
        process.env.CONSULTANT_2_PASSWORD?.trim() || "AgariTuvan2@2026",
      displayName: "Nhân viên tư vấn 2",
    },
    {
      email: "tuvan3@agari.vn",
      password:
        process.env.CONSULTANT_3_PASSWORD?.trim() || "AgariTuvan3@2026",
      displayName: "Nhân viên tư vấn 3",
    },
  ];

  const extra = process.env.CONSULTANT_ACCOUNTS?.trim();
  if (extra) {
    for (const pair of extra.split(",")) {
      const [rawEmail, rawPass] = pair.split(":");
      const email = rawEmail?.trim().toLowerCase();
      const password = rawPass?.trim();
      if (email && password) {
        defaults.push({
          email,
          password,
          displayName: "Nhân viên tư vấn",
        });
      }
    }
  }

  return defaults;
}

function getSessionSecret() {
  return (
    process.env.CONSULTANT_SESSION_SECRET?.trim() ||
    process.env.GOOGLE_PRIVATE_KEY?.slice(0, 32) ||
    "agari-consultant-chat-secret-2026"
  );
}

function signEmail(email: string, displayName: string): string {
  const payload = Buffer.from(
    JSON.stringify({ email, displayName, role: "consultant", iat: Date.now() }),
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

function verifyToken(
  token?: string,
): { email: string; displayName: string } | null {
  if (!token || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (parsed?.email && getAdminRole(parsed.email) === "consultant") {
      return {
        email: parsed.email,
        displayName: parsed.displayName || "Nhân viên tư vấn",
      };
    }
  } catch {
    return null;
  }
  return null;
}

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  const verified = verifyToken(token);
  if (!verified) {
    return NextResponse.json({ authenticated: false }, { status: 200 });
  }
  return NextResponse.json({
    authenticated: true,
    user: {
      uid: `consultant:${verified.email}`,
      email: verified.email,
      displayName: verified.displayName,
      role: "consultant",
    },
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body.email || "")
      .trim()
      .toLowerCase();
    const password = String(body.password || "");

    const matched = getConsultantAccounts().find(
      (acc) => acc.email === email && acc.password === password,
    );

    if (!matched) {
      return NextResponse.json(
        { error: "Tài khoản hoặc mật khẩu không chính xác." },
        { status: 401 },
      );
    }

    const token = signEmail(matched.email, matched.displayName);
    const response = NextResponse.json({
      authenticated: true,
      user: {
        uid: `consultant:${matched.email}`,
        email: matched.email,
        displayName: matched.displayName,
        role: "consultant",
      },
    });

    response.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Không thể đăng nhập." },
      { status: 400 },
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
