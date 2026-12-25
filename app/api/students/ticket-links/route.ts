import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin-db";
import { errorCode, runPool } from "@/lib/async/pool";
import { getVerifiedSession } from "@/lib/auth/session";
import type { ClearLinkEvent } from "@/types/ticket-links";

const MAX_IDS = 500;
const CONCURRENCY = 5;

// Запас на случай большого выбора: 500 студентов по 5 параллельно
export const maxDuration = 60;

/**
 * Удаляет ссылку на билет (только ticketUrl) у выбранных студентов.
 * Номер билета, выбор, имя и группа остаются.
 *
 * Ответ потоковый (NDJSON): по каждому студенту приходит событие «начал»,
 * затем «готово» или «ошибка», поэтому в таблице видно прогресс каждой строки.
 * Это не server action: экшены на клиенте выполняются строго по очереди
 * и не дают ни параллельности, ни потока событий.
 *
 * Маршрут вне proxy.ts, поэтому права проверяются здесь, с проверкой отзыва сессии.
 */
export async function POST(request: Request) {
    const session = await getVerifiedSession();
    if (!session) return new Response(null, { status: 401 });
    if (!session.isAdmin) return new Response(null, { status: 403 });

    let ids: string[];
    try {
        const body = (await request.json()) as { ids?: unknown };
        const raw = body?.ids;
        if (
            !Array.isArray(raw)
            || raw.length === 0
            || raw.length > MAX_IDS
            || raw.some(id => typeof id !== "string" || !id || id.includes("/"))
        ) {
            return new Response(null, { status: 400 });
        }
        ids = [...new Set(raw as string[])];
    }
    catch {
        return new Response(null, { status: 400 });
    }

    const db = adminDb();
    const encoder = new TextEncoder();
    let cancelled = false;

    const stream = new ReadableStream<Uint8Array>({
        async start(controller) {
            const send = (event: ClearLinkEvent) => {
                if (cancelled) return;
                controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
            };

            await runPool(ids, CONCURRENCY, async (id) => {
                if (cancelled) return; // клиент закрыл вкладку: остальное не трогаем
                send({ id, state: "running" });
                try {
                    await db
                        .collection("users")
                        .doc(id)
                        .update({ ticketUrl: FieldValue.delete() });
                    send({ id, state: "done" });
                }
                catch (err) {
                    console.error("Не удалось удалить ссылку у", id, err);
                    // 5 = NOT_FOUND: документа нет
                    send({
                        id,
                        state: "error",
                        reason: errorCode(err) === "5" ? "not_found" : "failed",
                    });
                }
            });

            if (!cancelled) controller.close();
        },
        cancel() {
            cancelled = true;
        },
    });

    return new Response(stream, {
        headers: {
            "Content-Type": "application/x-ndjson; charset=utf-8",
            "Cache-Control": "no-store",
        },
    });
}
