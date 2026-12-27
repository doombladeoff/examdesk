import { getSession } from "@/lib/auth/session";
import { LEAVE_TRACKING_ENABLED } from "@/utils/tracking/leave-tracking";
import { LeaveAlerts } from "./leave-alerts";

/**
 * Включает уведомления только администратору. Стоит в Suspense рядом с контентом,
 * а не оборачивает его: проверка сессии не задерживает первый кадр. Настоящие права
 * всё равно проверяет API (/api/exam/leave-events).
 */
export async function LeaveAlertsGate() {
    if (!LEAVE_TRACKING_ENABLED) return null;
    const session = await getSession();
    return session?.isAdmin ? <LeaveAlerts /> : null;
}
