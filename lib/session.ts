import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { adminAuth } from "@/lib/firebase/admin-auth";
import { SESSION_COOKIE } from "@/lib/constants";

async function readSession(checkRevoked: boolean) {
    const cookie = (await cookies()).get(SESSION_COOKIE)?.value;
    if (!cookie) return null;

    try {
        const token = await adminAuth().verifySessionCookie(cookie, checkRevoked);
        return {
            uid: token.uid,
            email: token.email,
            emailVerified: token.email_verified === true,
            name: token.name as string | undefined,
            picture: token.picture,
            isAdmin: token.admin === true,
        };
    }
    catch {
        return null;
    }
}

export const getSession = cache(() => readSession(false)); // меню, главная
export const getVerifiedSession = cache(() => readSession(true)); // админка

export function safeNextPath(next: string | undefined, fallback = "/") {
    return next && /^\/(?![/\\])[\w\-/?=&%.]*$/.test(next) ? next : fallback;
}

// /**
//  * Серверная проверка сессии. Вызывается в серверных компонентах.
//  * checkRevoked = true: отозванные сессии отклоняются сразу.
//  */
// export const getSession = cache(async () => {
//   const token = (await cookies()).get(SESSION_COOKIE)?.value;
//   if (!token) return null;

//   try {
//     return await adminAuth().verifySessionCookie(token, false);
//   } catch {
//     return null;
//   }
// });

// /** Разрешаем только внутренние пути, чтобы не получить open redirect. */
// export function safeNextPath(value: string | undefined, fallback = "/") {
//   if (!value || !value.startsWith("/") || value.startsWith("//")) {
//     return fallback;
//   }
//   return value;
// }
