import { NextResponse, type NextRequest } from "next/server";
import { adminAuth } from "@/lib/firebase/firebase-admin";
import { safeNextPath } from "@/lib/session";
import { SESSION_COOKIE } from "@/lib/constants";

const log = (decision: string, details: Record<string, unknown>) =>
  console.log(`[proxy] ${decision}`, JSON.stringify(details));

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const cookie = request.cookies.get(SESSION_COOKIE)?.value;
  const isLogin = pathname === "/login";

  let user = null;
  let verifyError: string | null = null;

  if (cookie) {
    try {
      // на /login проверяем и отзыв сессии, иначе возможен цикл редиректов
      user = await adminAuth().verifySessionCookie(cookie, isLogin);
    } catch (error) {
      verifyError = (error as { code?: string }).code ?? "unknown";
    }
  }

  if (isLogin) {
    if (!user) {
      log("pass /login", { hasCookie: !!cookie, verifyError });
      return NextResponse.next();
    }

    const next = safeNextPath(searchParams.get("next") ?? undefined, "/");
    log("redirect /login -> next", { uid: user.uid, next });
    return NextResponse.redirect(new URL(next, request.url));
  }

  if (!user) {
    const reason = !cookie ? "no_cookie" : `invalid_cookie:${verifyError}`;
    log("redirect -> /login", { path: pathname, reason });

    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (user.admin !== true) {
    log("redirect -> /?error=forbidden", {
      path: pathname,
      uid: user.uid,
      admin: user.admin ?? null,
      reason: "not_admin",
    });
    return NextResponse.redirect(new URL("/?error=forbidden", request.url));
  }

  log("allow", { path: pathname, uid: user.uid });
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/login"],
};
