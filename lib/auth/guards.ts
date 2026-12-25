import "server-only";
import { redirect } from "next/navigation";
import { getVerifiedSession } from "@/lib/auth/session";

/** Для страниц: без прав администратора уводит на вход или на главную. */
export async function requireAdmin() {
    const session = await getVerifiedSession();
    if (!session) redirect("/login?next=/admin");
    if (!session.isAdmin) redirect("/?error=forbidden");
    return session;
}

/**
 * Для серверных экшенов: их можно вызвать напрямую по HTTP, поэтому права
 * проверяются на каждый вызов, с проверкой отзыва сессии.
 */
export async function assertAdmin() {
    const session = await getVerifiedSession();
    if (!session?.isAdmin) throw new Error("Unauthorized");
    return session;
}
