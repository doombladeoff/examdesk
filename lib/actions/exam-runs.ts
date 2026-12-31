"use server";

import { Timestamp } from "firebase-admin/firestore";
import { revalidatePath } from "next/cache";
import { assertAdmin } from "@/lib/auth/guards";
import { HIDDEN_RUN, RUNS_COLLECTION } from "@/lib/exams/exam-runs";
import { listFinishedExams } from "@/lib/exams/exams";
import { REPORTS_COLLECTION } from "@/lib/exams/run-report";
import { adminDb } from "@/lib/firebase/admin-db";
import { deleteByQuery } from "@/lib/firebase/batch";
import { TABLES_COLLECTION } from "@/lib/grades/grade-tables";
import { MAX_RUNS_DELETE, isExamId } from "@/utils/validation/exam-validation";

/**
 * Удаляет одно завершённое проведение. Записи до появления истории хранятся только
 * в самом экзамене и имеют его id: такая запись скрывается, экзамен не меняется.
 */
async function removeRun(id: string) {
    const db = adminDb();
    await db.runTransaction(async (tx) => {
        const runRef = db.collection(RUNS_COLLECTION).doc(id);
        const examRef = db.collection("exam").doc(id);
        const [run, exam] = [await tx.get(runRef), (await tx.get(examRef)).data()];
        if (run.exists) {
            // Идущий экзамен ещё допишет сюда время завершения
            if (!run.data()?.finishedAt) throw new Error("Exam is running");
            tx.delete(runRef);
        }
        if (exam?.finishedAt && !exam.runId && exam.active !== true) tx.update(examRef, { runId: HIDDEN_RUN });
    });
    await Promise.all([REPORTS_COLLECTION, TABLES_COLLECTION].map(name => deleteByQuery(db, db.collection(name).where("runId", "==", id))));
}

/** Удаляет выбранные записи, в том числе с разных страниц. */
export async function deleteExamRuns(ids: string[]) {
    await assertAdmin();
    if (!Array.isArray(ids) || !ids.length || ids.length > MAX_RUNS_DELETE || !ids.every(isExamId)) throw new Error("Invalid request");
    await Promise.all([...new Set(ids)].map(removeRun));
    revalidatePath("/");
}

/** Очищает историю. Экзамены, студенты и идущие сейчас проведения остаются. */
export async function clearExamRuns() {
    await assertAdmin();
    const db = adminDb();
    const now = Timestamp.now();
    // У идущих проведений finishedAt равен null: сравнение с датой их не находит
    await deleteByQuery(db, db.collection(RUNS_COLLECTION).where("finishedAt", "<=", now));
    await deleteByQuery(db, db.collection(REPORTS_COLLECTION).where("finishedAt", "<=", now));
    // Ведомость загружают только для завершённых проведений
    await deleteByQuery(db, db.collection(TABLES_COLLECTION).where("savedAt", "<=", now));
    for (const exam of await listFinishedExams()) {
        if (!exam.runId) await removeRun(exam.id);
    }
    revalidatePath("/");
}
