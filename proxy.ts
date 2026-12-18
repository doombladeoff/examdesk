import { NextResponse, type NextRequest } from "next/server";
import { adminAuth } from "@/lib/firebase/firebase-admin";
import { safeNextPath } from "@/lib/session";
import { SESSION_COOKIE } from "@/lib/constants";

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const cookie = request.cookies.get(SESSION_COOKIE)?.value;
  const isLogin = pathname === "/login";

  // на /login проверяем и отзыв, чтобы не было цикла редиректов
  const user = cookie
    ? await adminAuth()
        .verifySessionCookie(cookie, isLogin)
        .catch(() => null)
    : null;

  if (isLogin) {
    if (!user) return NextResponse.next();

    const next = safeNextPath(searchParams.get("next") ?? undefined, "/");
    return NextResponse.redirect(new URL(next, request.url));
  }

  if (!user) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (user.admin !== true) {
    return NextResponse.redirect(new URL("/?error=forbidden", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/login"],
};

// import { NextResponse, type NextRequest } from "next/server";
// import { safeNextPath } from "@/lib/session";
// import { SESSION_COOKIE } from "@/lib/constants";

// export function proxy(request: NextRequest) {
//   const { pathname } = request.nextUrl;
//   const token = request.cookies.get(SESSION_COOKIE)?.value;

//   if (pathname.startsWith("/admin") && !token) {
//     const url = new URL("/login", request.url);
//     url.searchParams.set("next", pathname);

//     return NextResponse.redirect(url);
//   }

//   if (pathname === "/login" && token) {
//     const next = safeNextPath(
//       request.nextUrl.searchParams.get("next") ?? undefined,
//       "/",
//     );

//     return NextResponse.redirect(new URL(next, request.url));
//   }

//   return NextResponse.next();
// }

// export const config = {
//   matcher: ["/admin/:path*", "/login"],
// };
