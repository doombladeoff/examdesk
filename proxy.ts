import { NextResponse, type NextRequest } from "next/server";
import { adminAuth } from "@/lib/firebase/admin-auth";
import { safeNextPath } from "@/lib/session";
import { SESSION_COOKIE } from "@/lib/constants";

const log = (decision: string, details: Record<string, unknown>) =>
    console.log(`[proxy] ${decision}`, JSON.stringify(details));

export async function proxy(request: NextRequest) {
    const started = Date.now();
    const { pathname, searchParams } = request.nextUrl;
    const cookie = request.cookies.get(SESSION_COOKIE)?.value;
    const isLogin = pathname === "/login";

    let user = null;
    let verifyError: string | null = null;

    if (cookie) {
        try {
            // на /login проверяем и отзыв сессии, иначе возможен цикл редиректов
            user = await adminAuth().verifySessionCookie(cookie, isLogin);
        }
        catch (error) {
            verifyError = (error as { code?: string }).code ?? "unknown";
        }
    }

    // общие поля для каждого лога
    const base = {
        path: pathname,
        method: request.method,
        hasCookie: !!cookie,
        revokedChecked: isLogin,
        verifyMs: Date.now() - started,
    };

    if (isLogin) {
        if (!user) {
            log("pass /login", { ...base, verifyError });
            return NextResponse.next();
        }

        const next = safeNextPath(searchParams.get("next") ?? undefined, "/");
        log("redirect /login -> next", { ...base, uid: user.uid, next });
        return NextResponse.redirect(new URL(next, request.url));
    }

    if (!user) {
        const reason = !cookie ? "no_cookie" : `invalid_cookie:${verifyError}`;
        log("redirect -> /login", { ...base, reason });

        const url = new URL("/login", request.url);
        if (pathname !== "/") url.searchParams.set("next", pathname);
        return NextResponse.redirect(url);
    }

    if ((pathname.startsWith("/admin") || pathname === "/exam" || pathname.startsWith("/exam/")) && user.admin !== true) {
        log("redirect -> /?error=forbidden", {
            ...base,
            uid: user.uid,
            admin: user.admin ?? null,
            reason: "not_admin",
        });
        return NextResponse.redirect(new URL("/?error=forbidden", request.url));
    }

    log("allow", { ...base, uid: user.uid, admin: user.admin === true });
    return NextResponse.next();
}

export const config = {
    matcher: ["/", "/admin/:path*", "/exam/:path*", "/student/:path*", "/login"],
};
