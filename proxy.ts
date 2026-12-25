import { NextResponse, type NextRequest } from "next/server";
import { adminAuth } from "@/lib/firebase/admin-auth";
import { SESSION_COOKIE } from "@/lib/auth/constants";
import { safeNextPath } from "@/utils/url/url";

/** Обычное отсутствие входа: в лог не пишем. */
const EXPECTED_ERRORS = new Set(["auth/session-cookie-expired", "auth/session-cookie-revoked"]);

export async function proxy(request: NextRequest) {
    const { pathname, searchParams } = request.nextUrl;
    const cookie = request.cookies.get(SESSION_COOKIE)?.value;
    const isLogin = pathname === "/login";

    let user = null;
    if (cookie) {
        try {
            // на /login проверяем и отзыв сессии, иначе возможен цикл редиректов
            user = await adminAuth().verifySessionCookie(cookie, isLogin);
        }
        catch (error) {
            const code = (error as { code?: string }).code ?? "unknown";
            if (!EXPECTED_ERRORS.has(code)) console.warn("[proxy] session check failed:", code);
        }
    }

    if (isLogin) {
        if (!user) return NextResponse.next();
        const next = safeNextPath(searchParams.get("next") ?? undefined, "/");
        return NextResponse.redirect(new URL(next, request.url));
    }

    if (!user) {
        const url = new URL("/login", request.url);
        if (pathname !== "/") url.searchParams.set("next", pathname);
        return NextResponse.redirect(url);
    }

    const adminOnly = /^\/(admin|exam)(\/|$)/.test(pathname);
    if (adminOnly && user.admin !== true) {
        return NextResponse.redirect(new URL("/?error=forbidden", request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/", "/admin/:path*", "/exam/:path*", "/student/:path*", "/login"],
};
