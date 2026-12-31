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
import { GRADES_COLLECTION } from "@/lib/grades/grades";
import { MAX_RUNS_DELETE, isExamId } from "@/utils/validation/exam-validation";

/** Сколько проведений проверяется и удаляется одновременно. */
const PARALLEL = 20;

/**
 * Удаляет одно завершённое проведение. Записи до появления истории хранятся только
 * в самом экзамене и имеют его id: такая запись скрывается, экзамен не меняется.
 * Экзамен больше не ссылается на удалённое проведение: иначе кнопка «Оцінки» открывала бы пустую страницу.
 */
async function removeRun(id: string) {
    const db = adminDb();
    await db.runTransaction(async (tx) => {
        const runRef = db.collection(RUNS_COLLECTION).doc(id);
        const run = await tx.get(runRef);
        const examId = run.data()?.examId;
        const examRef = db.collection("exam").doc(typeof examId === "string" ? examId : id);
        const exam = (await tx.get(examRef)).data();
        if (run.exists) {
            // Идущий экзамен ещё допишет сюда время завершения
            if (!run.data()?.finishedAt) throw new Error("Exam is running");
            tx.delete(runRef);
        }
        if (exam?.finishedAt && (exam.runId ?? examRef.id) === id && exam.active !== true) tx.update(examRef, { runId: HIDDEN_RUN });
    });
    await Promise.all([REPORTS_COLLECTION, TABLES_COLLECTION].map(name => deleteByQuery(db, db.collection(name).where("runId", "==", id))));
}

/** За проведение есть оценки или таблица. */
async function hasGrades(id: string) {
    const db = adminDb();
    const [table, grade] = await Promise.all([
        db.collection(TABLES_COLLECTION).doc(id).get(),
        db.collection(GRADES_COLLECTION).where("runId", "==", id).where("graded", "==", true).limit(1).get(),
    ]);
    return table.exists || !grade.empty;
}

/** Удаляет проведения без оценок. Возвращает те, что остались. */
async function removeUngraded(ids: string[]) {
    const kept: string[] = [];
    for (let i = 0; i < ids.length; i += PARALLEL) {
        await Promise.all(ids.slice(i, i + PARALLEL).map(async (id) => {
            if (await hasGrades(id)) kept.push(id);
            else await removeRun(id);
        }));
    }
    return kept;
}

function refreshHistory() {
    revalidatePath("/");
    revalidatePath("/exam");
}

/** Удаляет одну запись вместе с таблицей оценок. О таблице предупреждает окно подтверждения. */
export async function deleteExamRun(id: string) {
    await assertAdmin();
    if (!isExamId(id)) throw new Error("Invalid request");
    await removeRun(id);
    refreshHistory();
}

/**
 * Удаляет выбранные записи, в том числе с разных страниц. Проведения с оценками или таблицей
 * остаются: среди многих строк их легко не заметить. Возвращает, сколько осталось.
 */
export async function deleteExamRuns(ids: string[]) {
    await assertAdmin();
    if (!Array.isArray(ids) || !ids.length || ids.length > MAX_RUNS_DELETE || !ids.every(isExamId)) throw new Error("Invalid request");
    const kept = await removeUngraded([...new Set(ids)]);
    refreshHistory();
    return kept.length;
}

/** Очищает историю. Экзамены, студенты, идущие сейчас проведения и те, за которые есть оценки, остаются. Возвращает, сколько записей осталось. */
export async function clearExamRuns() {
    await assertAdmin();
    // У идущих проведений finishedAt равен null: сравнение с датой их не находит
    const [recorded, finished] = await Promise.all([
        adminDb().collection(RUNS_COLLECTION).where("finishedAt", "<=", Timestamp.now()).select().get(),
        listFinishedExams(),
    ]);
    const kept = await removeUngraded([...recorded.docs.map(doc => doc.id), ...finished.filter(exam => !exam.runId).map(exam => exam.id)]);
    refreshHistory();
    return kept.length;
}
