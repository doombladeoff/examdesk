import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/paths";
import { SESSION_COOKIE } from "@/lib/constants";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;

  if (pathname.startsWith("/admin") && !token) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname);

    return NextResponse.redirect(url);
  }

  if (pathname === "/login" && token) {
    const next = safeNextPath(
      request.nextUrl.searchParams.get("next") ?? undefined,
      "/",
    );

    return NextResponse.redirect(new URL(next, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/login"],
};
