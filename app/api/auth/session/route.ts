import { NextResponse } from "next/server";
import { adminAuth } from "@/lib/firebase/firebase-admin";
import { SESSION_COOKIE, SESSION_MAX_AGE_SECONDS } from "@/lib/constants";

export const dynamic = "force-dynamic";

// Обмен Firebase ID token на httpOnly session cookie (для любого аккаунта)
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const idToken = body?.idToken;

  if (typeof idToken !== "string") {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  const auth = adminAuth();

  try {
    const decoded = await auth.verifyIdToken(idToken, true);

    // Принимаем только свежий вход (не старше 5 минут)
    if (Date.now() / 1000 - decoded.auth_time > 5 * 60) {
      return NextResponse.json(
        { error: "recent_login_required" },
        { status: 401 },
      );
    }

    const sessionCookie = await auth.createSessionCookie(idToken, {
      expiresIn: SESSION_MAX_AGE_SECONDS * 1000,
    });

    const response = NextResponse.json({ ok: true });
    response.cookies.set(SESSION_COOKIE, sessionCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
    });
    return response;
  } catch {
    return NextResponse.json({ error: "invalid_token" }, { status: 401 });
  }
}
