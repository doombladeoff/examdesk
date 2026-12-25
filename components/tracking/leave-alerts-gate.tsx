import { getSession } from "@/lib/auth/session";
import { LeaveAlerts } from "./leave-alerts";

/**
 * Включает уведомления только администратору. Стоит в Suspense рядом с контентом,
 * а не оборачивает его: проверка сессии не задерживает первый кадр. Настоящие права
 * всё равно проверяет API (/api/exam/leave-events).
 */
export async function LeaveAlertsGate() {
    const session = await getSession();
    return session?.isAdmin ? <LeaveAlerts /> : null;
}
