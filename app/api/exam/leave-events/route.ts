import { listLeaveEvents } from "@/lib/tracking/leave-events";
import { getVerifiedSession } from "@/lib/auth/session";

/**
 * Лента событий для администратора: клиент опрашивает её каждые несколько секунд.
 * Маршрут вне proxy.ts, поэтому права проверяются здесь, с проверкой отзыва сессии.
 */
export async function GET(request: Request) {
    const session = await getVerifiedSession();
    if (!session) return new Response(null, { status: 401 });
    if (!session.isAdmin) return new Response(null, { status: 403 });

    const raw = new URL(request.url).searchParams.get("since");
    const since = raw ? new Date(raw) : undefined;
    if (since && Number.isNaN(since.getTime())) {
        return new Response(null, { status: 400 });
    }

    const events = await listLeaveEvents(since);
    return Response.json({ events }, { headers: { "Cache-Control": "no-store" } });
}
