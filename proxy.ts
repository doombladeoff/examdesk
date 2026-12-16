import { NextResponse, type NextRequest } from "next/server";
import { adminAuth } from "@/lib/firebase/firebase-admin";
import { safeNextPath } from "@/lib/paths";
import { SESSION_COOKIE } from "@/lib/constants";

// В Next.js 16 proxy.ts заменяет middleware.ts и работает в Node.js runtime,
// поэтому здесь можно использовать firebase-admin.
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;

  let decoded = null;
  if (token) {
    try {
      // Без checkRevoked, чтобы не ходить в сеть на каждый запрос.
      // Строгая проверка и роль админа выполняются на сервере в самих страницах.
      decoded = await adminAuth().verifySessionCookie(token, false);
    } catch {
      decoded = null;
    }
  }

  // Защита /admin: нужна валидная сессия
  if (pathname.startsWith("/admin")) {
    if (!decoded) {
      const url = new URL("/login", request.url);
      url.searchParams.set("next", pathname);

      const response = NextResponse.redirect(url);
      if (token) response.cookies.delete(SESSION_COOKIE); // чистим битую или просроченную cookie
      return response;
    }
    // Роль админа проверяет app/admin/layout.tsx (requireAdmin)
  }

  // Уже вошедшему пользователю страница входа не нужна
  if (pathname === "/login" && decoded) {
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
