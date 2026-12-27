import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin-db";
import { LEAVE_COLLECTION } from "@/lib/tracking/leave-events";
import { errorCode } from "@/lib/async/pool";
import { getSession, verifiedEmail } from "@/lib/auth/session";
import { isLeaveReason } from "@/types/leave-event";
import { findExamStudent } from "@/lib/exams/exams";
import { LEAVE_TRACKING_ENABLED } from "@/utils/tracking/leave-tracking";

/** События одного студента не чаще, чем раз в такое окно (мс): защита от спама. */
const BUCKET_MS = 3000;

/**
 * Общие проверки. Личность берётся из сессии, а не из тела запроса: подделать
 * чужое имя нельзя. У администраторов события не фиксируются.
 */
async function readRequest(request: Request) {
    // Вкладка, открытая до отключения контроля, ещё может прислать событие
    if (!LEAVE_TRACKING_ENABLED) return new Response(null, { status: 204 });
    // Кросс-сайтовая форма не может отправить JSON без CORS-проверки
    if (!request.headers.get("content-type")?.includes("application/json")) {
        return new Response(null, { status: 415 });
    }

    const session = await getSession();
    if (!session) return new Response(null, { status: 401 });
    if (session.isAdmin) return new Response(null, { status: 204 });

    const body = await request.json().catch(() => null) as Record<string, unknown> | null;
    if (typeof body?.examId !== "string") return new Response(null, { status: 400 });

    const assignment = await findExamStudent(body.examId, verifiedEmail(session));
    if (!assignment || !assignment.exam.active) return new Response(null, { status: 403 });
    return { session, body, assignment };
}

/**
 * Студент сообщает, что покинул окно экзамена. Событие пишется, только если
 * у студента назначен билет.
 *
 * Идентификатор документа = uid + окно времени, поэтому повтор в пределах окна
 * (blur и visibilitychange одного переключения, дребезг) не создаёт второго события.
 */
export async function POST(request: Request) {
    const read = await readRequest(request);
    if (read instanceof Response) return read;
    const { session, body: { reason }, assignment: { exam, student } } = read;

    if (!isLeaveReason(reason)) return new Response(null, { status: 400 });
    const assigned = student.ticketNumber != null || !!student.choice;
    if (!assigned) return new Response(null, { status: 204 });

    const bucket = Math.floor(Date.now() / BUCKET_MS);

    const ref = adminDb().collection(LEAVE_COLLECTION).doc(`${session.uid}_${exam.id}_${bucket}`);

    try {
        await ref.create({
            uid: session.uid,
            studentId: student.id,
            examId: exam.id,
            examName: exam.name.trim(),
            name: student.name || session.name || "",
            email: student.email || session.email || "",
            ticketNumber: student.ticketNumber ?? null,
            reason,
            at: FieldValue.serverTimestamp(),
            returnedAt: null,
        });
    }
    catch (err) {
        try {
            // 6 = ALREADY_EXISTS: в этом окне уже есть уход, новый продолжает его
            if (errorCode(err) !== "6") throw err;
            await ref.update({ returnedAt: null });
        }
        catch (error) {
            console.error("Не удалось записать событие выхода из окна:", error);
            return new Response(null, { status: 500 });
        }
    }

    return Response.json({ id: ref.id });
}

/**
 * Студент вернулся в окно экзамена: id пришёл в ответе на уход. Закрыть можно только
 * свою запись и только один раз; время ставит сервер. После завершения экзамена
 * возвращение не пишется, иначе в длительность попало бы время уже без экзамена.
 */
export async function PATCH(request: Request) {
    const read = await readRequest(request);
    if (read instanceof Response) return read;
    const { session, body, assignment } = read;

    const id = body.id;
    if (typeof id !== "string" || !/^[\w-]+$/.test(id) || !id.startsWith(`${session.uid}_${assignment.exam.id}_`)) {
        return new Response(null, { status: 400 });
    }

    const db = adminDb();
    const ref = db.collection(LEAVE_COLLECTION).doc(id);
    try {
        await db.runTransaction(async (tx) => {
            // Запись могли удалить вместе с журналом: заново её не создаём
            if ((await tx.get(ref)).data()?.returnedAt !== null) return;
            tx.update(ref, { returnedAt: FieldValue.serverTimestamp() });
        });
    }
    catch (error) {
        console.error("Не удалось записать возвращение в окно:", error);
        return new Response(null, { status: 500 });
    }
    return new Response(null, { status: 204 });
}
