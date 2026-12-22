import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin-db";
import { LEAVE_COLLECTION } from "@/lib/leave-events";
import { errorCode } from "@/lib/pool";
import { getSession } from "@/lib/session";
import { isLeaveReason } from "@/types/leave-event";
import { findExamStudent } from "@/lib/exams";

/** События одного студента не чаще, чем раз в такое окно (мс): защита от спама. */
const BUCKET_MS = 3000;

/**
 * Студент сообщает, что покинул окно экзамена. Личность берётся из сессии,
 * а не из тела запроса: подделать чужое имя нельзя. Событие пишется, только если
 * у студента назначен билет, у администраторов события не фиксируются.
 *
 * Идентификатор документа = uid + окно времени, поэтому повтор в пределах окна
 * (blur и visibilitychange одного переключения, дребезг) не создаёт второго события.
 */
export async function POST(request: Request) {
    // Кросс-сайтовая форма не может отправить JSON без CORS-проверки
    if (!request.headers.get("content-type")?.includes("application/json")) {
        return new Response(null, { status: 415 });
    }

    const session = await getSession();
    if (!session) return new Response(null, { status: 401 });
    if (session.isAdmin) return new Response(null, { status: 204 });

    let reason: unknown;
    let examId: unknown;
    try {
        const body = await request.json() as { reason?: unknown; examId?: unknown };
        reason = body?.reason;
        examId = body?.examId;
    }
    catch {
        return new Response(null, { status: 400 });
    }
    if (!isLeaveReason(reason)) return new Response(null, { status: 400 });

    if (typeof examId !== "string") return new Response(null, { status: 400 });
    const assignment = await findExamStudent(examId, session.emailVerified ? session.email ?? "" : "");
    if (!assignment || !assignment.exam.active) return new Response(null, { status: 403 });
    const student = assignment.student;
    const assigned = student.ticketNumber != null || !!student.choice;
    if (!assigned) return new Response(null, { status: 204 });

    const bucket = Math.floor(Date.now() / BUCKET_MS);

    try {
        await adminDb()
            .collection(LEAVE_COLLECTION)
            .doc(`${session.uid}_${examId}_${bucket}`)
            .create({
                uid: session.uid,
                studentId: student.id,
                examId,
                examName: assignment.exam.name.trim(),
                name: student.name || session.name || "",
                email: student.email || session.email || "",
                ticketNumber: student.ticketNumber ?? null,
                reason,
                at: FieldValue.serverTimestamp(),
            });
    }
    catch (err) {
        // 6 = ALREADY_EXISTS: событие в этом окне уже записано
        if (errorCode(err) !== "6") {
            console.error("Не удалось записать событие выхода из окна:", err);
            return new Response(null, { status: 500 });
        }
    }

    return new Response(null, { status: 204 });
}
