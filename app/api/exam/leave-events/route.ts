import { listLeaveEvents } from "@/lib/tracking/leave-events";
import { getVerifiedSession } from "@/lib/auth/session";
import { hasActiveExam } from "@/lib/exams/exams";
import { LEAVE_TRACKING_ENABLED } from "@/utils/tracking/leave-tracking";

/**
 * Лента событий для администратора: клиент опрашивает её каждые несколько секунд.
 * Уходы пишутся только во время экзамена. Клиент, который уже видел, что экзамен не идёт,
 * присылает idle=1: тогда журнал читается, только если экзамен с тех пор начался.
 * Маршрут вне proxy.ts, поэтому права проверяются здесь, с проверкой отзыва сессии.
 */
export async function GET(request: Request) {
    const session = await getVerifiedSession();
    if (!session) return new Response(null, { status: 401 });
    if (!session.isAdmin) return new Response(null, { status: 403 });

    if (!LEAVE_TRACKING_ENABLED) return Response.json({ active: false, events: [] }, { headers: { "Cache-Control": "no-store" } });

    const params = new URL(request.url).searchParams;
    const raw = params.get("since");
    const since = raw ? new Date(raw) : undefined;
    if (since && Number.isNaN(since.getTime())) {
        return new Response(null, { status: 400 });
    }

    // Сначала экзамен, потом журнал: последние записи перед завершением не потеряются
    const active = await hasActiveExam();
    const events = active || params.get("idle") !== "1" ? await listLeaveEvents(since) : [];
    return Response.json({ active, events }, { headers: { "Cache-Control": "no-store" } });
}
