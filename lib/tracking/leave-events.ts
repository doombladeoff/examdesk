import "server-only";
import { Timestamp, type DocumentData } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin-db";
import { toDate } from "@/utils/date/date";
import { isLeaveReason, type LeaveEvent } from "@/types/leave-event";
import { findExam } from "@/lib/exams/exams";

export const LEAVE_COLLECTION = "leaveEvents";

/** Первая загрузка ленты и максимум за один опрос. */
const FIRST_PAGE = 50;
const POLL_PAGE = 100;

function toEvent(id: string, data: DocumentData): LeaveEvent | null {
    const at = toDate(data.at);
    if (!at || !isLeaveReason(data.reason)) return null;

    return {
        id,
        examId: typeof data.examId === "string" ? data.examId : undefined,
        examName: typeof data.examName === "string" ? data.examName : undefined,
        uid: String(data.uid ?? ""),
        studentId: String(data.studentId ?? data.uid ?? ""),
        name: typeof data.name === "string" ? data.name : "",
        email: typeof data.email === "string" ? data.email : "",
        ticketNumber:
            typeof data.ticketNumber === "number" ? data.ticketNumber : null,
        reason: data.reason,
        at: at.toISOString(),
        returnedAt: data.returnedAt === undefined ? undefined : toDate(data.returnedAt)?.toISOString() ?? null,
    };
}

/**
 * Лента для администратора, новые сверху. Без since: последние события.
 * С since: только новые уходы и возвращения после этого времени (клиент передаёт курсор с запасом
 * и убирает повторы по id).
 */
export async function listLeaveEvents(since?: Date): Promise<LeaveEvent[]> {
    const collection = adminDb().collection(LEAVE_COLLECTION);
    const snaps = since
        ? await Promise.all(["at", "returnedAt"].map(field =>
                collection.where(field, ">", Timestamp.fromDate(since)).orderBy(field, "desc").limit(POLL_PAGE).get()))
        : [await collection.orderBy("at", "desc").limit(FIRST_PAGE).get()];

    // Короткий уход попадает в оба запроса
    const docs = new Map(snaps.flatMap(snap => snap.docs).map(doc => [doc.id, doc]));
    const events = [...docs.values()]
        .map(doc => toEvent(doc.id, doc.data()))
        .filter((e): e is LeaveEvent => e !== null);

    return withExamNames(events);
}

/** Все уходы одного студента, новые сверху. Порядок задаётся здесь: запросу хватает обычного индекса по uid. */
export async function listStudentLeaveEvents(uid: string): Promise<LeaveEvent[]> {
    const snap = await adminDb().collection(LEAVE_COLLECTION).where("uid", "==", uid).get();
    const events = snap.docs
        .map(doc => toEvent(doc.id, doc.data()))
        .filter((e): e is LeaveEvent => e !== null)
        .sort((a, b) => b.at.localeCompare(a.at));
    return withExamNames(events);
}

async function withExamNames(events: LeaveEvent[]): Promise<LeaveEvent[]> {
    // Older events may have an exam ID without a saved name.
    const missingIds = [...new Set(events.filter(e => !e.examName?.trim() && e.examId).map(e => e.examId!))];
    const names = new Map(await Promise.all(missingIds.map(async (id) => {
        const exam = await findExam(id);
        return [id, exam?.name ?? ""] as const;
    })));
    return events.map(event => ({
        ...event,
        examName: event.examName?.trim() || (event.examId ? names.get(event.examId) || undefined : undefined),
    }));
}
