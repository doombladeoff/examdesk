"use server";

import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { assertAdmin } from "@/lib/auth/guards";
import { RUNS_COLLECTION } from "@/lib/exams/exam-runs";
import { adminDb } from "@/lib/firebase/admin-db";
import { writeInBatches } from "@/lib/firebase/batch";
import { GRADES_COLLECTION, gradeKey, toGrade } from "@/lib/grades/grades";
import type { Grade, GradedRun } from "@/types/grade";
import { isGradeValue } from "@/utils/grades/grades";
import { MAX_EMAIL, isExamId, normalizeEmail } from "@/utils/validation/exam-validation";

/** Сколько последних изменений оценки хранится. */
const MAX_HISTORY = 50;

function validateRun(run: GradedRun) {
    if (!run || !isExamId(run.runId) || !isExamId(run.examId)) throw new Error("Invalid request");
}

function validateEmail(value: string) {
    const email = normalizeEmail(value);
    if (!email.includes("@") || email.length > MAX_EMAIL) throw new Error("Invalid email");
    return email;
}

/** Название и время экзамена остаются в самой оценке: экзамен и запись о нём могут удалить. */
async function describeRun({ runId, examId }: GradedRun) {
    const db = adminDb();
    const run = (await db.collection(RUNS_COLLECTION).doc(runId).get()).data();
    if (run) return { examId: typeof run.examId === "string" ? run.examId : examId, examName: run.name, heldAt: run.startedAt ?? null };
    // Записи в истории нет: экзамен старый или историю очистили
    const exam = (await db.collection("exam").doc(examId).get()).data();
    if (!exam || (exam.runId ?? examId) !== runId || !exam.startedAt) throw new Error("Run not found");
    return { examId, examName: exam.name, heldAt: exam.startedAt };
}

export type SaveGradeResult =
    | { ok: true; grade: Grade }
    /** Пока оценку вводили, её изменил другой преподаватель. */
    | { ok: false; grade: Grade; by: string };

/** Ставит, меняет или убирает (null) оценку. expected: какой её видел тот, кто меняет. */
export async function saveGrade(run: GradedRun, address: string, value: number | null, expected: number | null): Promise<SaveGradeResult> {
    const admin = await assertAdmin();
    validateRun(run);
    const email = validateEmail(address);
    if ([value, expected].some(item => item !== null && !isGradeValue(item))) throw new Error("Invalid grade");
    const details = await describeRun(run);
    const db = adminDb();
    const ref = db.collection(GRADES_COLLECTION).doc(gradeKey(run.runId, email));

    return db.runTransaction(async (tx) => {
        const data = (await tx.get(ref)).data();
        const current: Grade = data ? toGrade(data) : { email, value: null, published: false };
        // Ответ мог потеряться по дороге: повтор той же оценки не ошибка
        if (current.value === value) return { ok: true, grade: current };
        if (current.value !== expected) return { ok: false, grade: current, by: data?.updatedBy?.name || data?.updatedBy?.email || "" };

        // Убранную оценку студент не видит, и новая на её месте снова ждёт показа
        const grade: Grade = { email, value, published: value !== null && current.value !== null && current.published };
        const by = { uid: admin.uid, name: admin.name ?? "", email: admin.email ?? "" };
        tx.set(ref, {
            ...details,
            runId: run.runId,
            ...grade,
            graded: value !== null,
            updatedAt: FieldValue.serverTimestamp(),
            updatedBy: by,
            history: [...(data?.history ?? []), { value, by, at: Timestamp.now() }].slice(-MAX_HISTORY),
        });
        return { ok: true, grade };
    });
}

/** Показывает оценку студенту или скрывает её. */
export async function setGradePublished(run: GradedRun, address: string, published: boolean): Promise<Grade> {
    await assertAdmin();
    validateRun(run);
    if (typeof published !== "boolean") throw new Error("Invalid request");
    const db = adminDb();
    const ref = db.collection(GRADES_COLLECTION).doc(gradeKey(run.runId, validateEmail(address)));
    return db.runTransaction(async (tx) => {
        const data = (await tx.get(ref)).data();
        const grade = data && toGrade(data);
        if (!grade || grade.value === null) throw new Error("Grade not found");
        tx.update(ref, { published });
        return { ...grade, published };
    });
}

/** Показывает студентам все оценки проведения. Возвращает их, чтобы страница не отстала от базы. */
export async function publishGrades(run: GradedRun): Promise<Grade[]> {
    await assertAdmin();
    validateRun(run);
    const db = adminDb();
    const found = await db.collection(GRADES_COLLECTION).where("runId", "==", run.runId).where("graded", "==", true).get();
    await writeInBatches(db, found.docs.filter(doc => doc.data().published !== true), (batch, doc) => batch.update(doc.ref, { published: true }));
    return found.docs.map(doc => ({ ...toGrade(doc.data()), published: true }));
}
