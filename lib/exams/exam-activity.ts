import "server-only";
import { FieldValue, Timestamp, type DocumentData } from "firebase-admin/firestore";
import { studentKey, type Exam } from "@/lib/exams/exams";
import { adminDb } from "@/lib/firebase/admin-db";
import type { ExamActivity } from "@/types/exam-activity";
import { toDate } from "@/utils/date/date";
import { normalizeEmail } from "@/utils/validation/exam-validation";

/** Подколлекция экзамена. Документ студента переживает правку списка и переписывается при новом запуске. */
export const ACTIVITY = "activity";

type RunningExam = Pick<Exam, "id" | "runId">;

/**
 * Отмечает, что студент открыл страницу экзамена (enter) или билет (open). Пишется только
 * первый раз за проведение, поэтому за экзамен на студента приходится не больше двух записей.
 */
export async function recordActivity(exam: RunningExam, email: string, event: "enter" | "open") {
    const db = adminDb();
    const ref = db.collection("exam").doc(exam.id).collection(ACTIVITY).doc(studentKey(email));
    try {
        await db.runTransaction(async (tx) => {
            const data = (await tx.get(ref)).data();
            const known = data?.runId === exam.runId ? data : undefined;
            if (known?.enteredAt && (event === "enter" || known.openedAt)) return;
            const now = FieldValue.serverTimestamp();
            tx.set(ref, {
                email: normalizeEmail(email),
                runId: exam.runId,
                enteredAt: known?.enteredAt ?? now,
                openedAt: known?.openedAt ?? (event === "open" ? now : null),
                updatedAt: now,
            });
        });
    }
    catch (error) {
        // Отметка для преподавателя: из-за неё студент не должен остаться без билета
        console.error("Could not record exam activity", exam.id, error);
    }
}

function toActivity(data: DocumentData): ExamActivity {
    return {
        email: typeof data.email === "string" ? data.email : "",
        enteredAt: toDate(data.enteredAt)?.toISOString() ?? null,
        openedAt: toDate(data.openedAt)?.toISOString() ?? null,
    };
}

/** Отметки последнего проведения. С since: только изменившиеся после этого времени. */
export async function listActivity(exam: RunningExam, since?: Date): Promise<ExamActivity[]> {
    const collection = adminDb().collection("exam").doc(exam.id).collection(ACTIVITY);
    const query = since ? collection.where("updatedAt", ">", Timestamp.fromDate(since)) : collection.where("runId", "==", exam.runId);
    const snap = await query.get();
    return snap.docs.map(doc => doc.data()).filter(data => data.runId === exam.runId).map(toActivity);
}
