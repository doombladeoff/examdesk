import "server-only";
import { Timestamp, type DocumentData } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin-db";
import { toDate } from "@/utils/date";
import { isLeaveReason, type LeaveEvent } from "@/types/leave-event";
import { findExam } from "@/lib/exams";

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
    };
}

/**
 * Лента для администратора, новые сверху. Без since: последние события.
 * С since: только то, что новее этого времени (клиент передаёт курсор с запасом
 * и убирает повторы по id).
 */
export async function listLeaveEvents(since?: Date): Promise<LeaveEvent[]> {
    let query = adminDb()
        .collection(LEAVE_COLLECTION)
        .orderBy("at", "desc")
        .limit(since ? POLL_PAGE : FIRST_PAGE);

    if (since) query = query.where("at", ">", Timestamp.fromDate(since));

    const snap = await query.get();
    const events = snap.docs
        .map(doc => toEvent(doc.id, doc.data()))
        .filter((e): e is LeaveEvent => e !== null);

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
