import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { adminAuth } from "@/lib/firebase/admin-auth";
import { SESSION_COOKIE } from "@/lib/auth/constants";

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

/** Почта, по которой ищутся экзамены студента. Неподтверждённая не даёт доступа. */
export function verifiedEmail(session: { email?: string; emailVerified: boolean }) {
    return session.emailVerified ? session.email ?? "" : "";
}
