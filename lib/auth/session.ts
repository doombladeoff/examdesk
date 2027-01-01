import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { adminAuth } from "@/lib/firebase/admin-auth";
import { SESSION_COOKIE } from "@/lib/auth/constants";

/** С этими ответами Firebase сессия закрыта. Остальные ошибки значат, что проверить не удалось. */
const CLOSED = new Set(["auth/session-cookie-revoked", "auth/user-disabled", "auth/user-not-found"]);

/** Сессия по одной подписи cookie, без запроса к Firebase: закрытую раньше срока она не отличает. */
export const getCookieSession = cache(async () => {
    const cookie = (await cookies()).get(SESSION_COOKIE)?.value;
    if (!cookie) return null;

    try {
        const token = await adminAuth().verifySessionCookie(cookie);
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
});

/** Не закрыта ли сессия раньше срока. Один запрос к Firebase на всю страницу. */
const checkSession = cache(async (): Promise<"open" | "closed" | "unknown"> => {
    const cookie = (await cookies()).get(SESSION_COOKIE)?.value;
    if (!cookie) return "closed";
    try {
        await adminAuth().verifySessionCookie(cookie, true);
        return "open";
    }
    catch (error) {
        return CLOSED.has((error as { code?: string }).code ?? "") ? "closed" : "unknown";
    }
});

/** Для страниц и билета. Если Firebase не ответил, сессия действует: из-за сбоя студент не должен остаться без билета. */
export const getSession = cache(async () => {
    const session = await getCookieSession();
    return session && await checkSession() !== "closed" ? session : null;
});

/** Для управления: сессия должна быть точно проверена. */
export const getVerifiedSession = cache(async () => {
    const session = await getCookieSession();
    return session && await checkSession() === "open" ? session : null;
});

/** Почта, по которой ищутся экзамены студента. Неподтверждённая не даёт доступа. */
export function verifiedEmail(session: { email?: string; emailVerified: boolean }) {
    return session.emailVerified ? session.email ?? "" : "";
}
