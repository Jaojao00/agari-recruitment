import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "crypto";
import { getAdminRole } from "@/lib/auth/roles";

const COOKIE_NAME = "agari_consultant_session";
const DEFAULT_CONSULTANT_EMAIL =
  process.env.CONSULTANT_EMAIL?.trim().toLowerCase() || "tuvan@agari.vn";
const DEFAULT_CONSULTANT_PASSWORD =
  process.env.CONSULTANT_PASSWORD?.trim() || "AgariTuvan@2026";

function getSessionSecret() {
  return (
    process.env.CONSULTANT_SESSION_SECRET?.trim() ||
    process.env.GOOGLE_PRIVATE_KEY?.slice(0, 32) ||
    "agari-consultant-chat-secret-2026"
  );
}

function signEmail(email: string): string {
  const payload = Buffer.from(
    JSON.stringify({ email, role: "consultant", iat: Date.now() }),
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

function verifyToken(token?: string): { email: string } | null {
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
      return { email: parsed.email };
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
      displayName: "Nhân viên tư vấn",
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

    if (
      email !== DEFAULT_CONSULTANT_EMAIL ||
      password !== DEFAULT_CONSULTANT_PASSWORD
    ) {
      return NextResponse.json(
        { error: "Tài khoản hoặc mật khẩu không chính xác." },
        { status: 401 },
      );
    }

    const token = signEmail(email);
    const response = NextResponse.json({
      authenticated: true,
      user: {
        uid: `consultant:${email}`,
        email,
        displayName: "Nhân viên tư vấn",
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
