import "server-only";
import { FieldValue, type DocumentData, type Transaction } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin-db";
import { listFinishedExams } from "@/lib/exams/exams";
import type { ExamRun, RunPerson } from "@/types/exam-run";
import { toDate } from "@/utils/date/date";

export const RUNS_COLLECTION = "examRuns";
/** Вместо id проведения в экзамене, запись о котором убрали из истории. */
export const HIDDEN_RUN = "hidden";
/** Столько последних проведений читает главная. */
const HISTORY_LIMIT = 50;

type Admin = { uid: string; name?: string; email?: string };

const runs = () => adminDb().collection(RUNS_COLLECTION);
const toPerson = ({ uid, name, email }: Admin): RunPerson => ({ uid, name: name ?? "", email: email ?? "" });

/**
 * Проведение до появления истории есть только в самом экзамене. Перед новым запуском
 * и удалением, которые его сотрут, оно переносится в историю.
 */
export function recordEarlierRun(tx: Transaction, examId: string, exam: DocumentData) {
    if (exam.runId || !exam.finishedAt) return;
    tx.set(runs().doc(examId), {
        examId,
        name: exam.name,
        startedAt: exam.startedAt ?? exam.finishedAt,
        finishedAt: exam.finishedAt,
        startedBy: null,
        finishedBy: null,
        students: null,
    });
}

/**
 * Проведение хранится отдельно от экзамена: запись остаётся после повторного запуска
 * и удаления экзамена. Возвращает поля, которые нужно записать в сам экзамен.
 */
export function recordRunStart(tx: Transaction, examId: string, exam: DocumentData, admin: Admin, students: number) {
    recordEarlierRun(tx, examId, exam);
    const run = runs().doc();
    tx.set(run, {
        examId,
        name: exam.name,
        students,
        startedAt: FieldValue.serverTimestamp(),
        startedBy: toPerson(admin),
        finishedAt: null,
        finishedBy: null,
    });
    return { runId: run.id };
}

export function recordRunFinish(tx: Transaction, examId: string, exam: DocumentData, admin: Admin) {
    const finish = { name: exam.name, finishedAt: FieldValue.serverTimestamp(), finishedBy: toPerson(admin) };
    if (typeof exam.runId === "string") {
        tx.set(runs().doc(exam.runId), finish, { merge: true });
        return { runId: exam.runId };
    }
    // Экзамен запустили до появления истории: кто это сделал, неизвестно
    const run = runs().doc();
    tx.set(run, { examId, students: null, startedAt: exam.startedAt ?? FieldValue.serverTimestamp(), startedBy: null, ...finish });
    return { runId: run.id };
}

function readPerson(value: unknown): RunPerson | null {
    if (!value || typeof value !== "object") return null;
    const { uid, name, email } = value as Record<string, unknown>;
    if (typeof uid !== "string") return null;
    return { uid, name: typeof name === "string" ? name : "", email: typeof email === "string" ? email : "" };
}

/** Завершённые проведения, новые сверху. */
export async function listExamRuns(): Promise<ExamRun[]> {
    const [snap, finished] = await Promise.all([
        runs().orderBy("startedAt", "desc").limit(HISTORY_LIMIT).get(),
        listFinishedExams(),
    ]);
    const recorded = snap.docs.flatMap((doc): ExamRun[] => {
        const data = doc.data();
        const finishedAt = toDate(data.finishedAt)?.toISOString();
        if (!finishedAt) return [];
        return [{
            id: doc.id,
            name: typeof data.name === "string" ? data.name : "",
            startedAt: toDate(data.startedAt)?.toISOString() ?? null,
            finishedAt,
            startedBy: readPerson(data.startedBy),
            finishedBy: readPerson(data.finishedBy),
            students: typeof data.students === "number" ? data.students : null,
        }];
    });
    // Экзамены, завершённые до появления истории: время взято из самого экзамена
    const earlier = finished.filter(exam => !exam.runId).map((exam): ExamRun => ({
        id: exam.id,
        name: exam.name,
        startedAt: exam.startedAt,
        finishedAt: exam.finishedAt!,
        startedBy: null,
        finishedBy: null,
        students: null,
    }));
    return [...recorded, ...earlier]
        .sort((a, b) => b.finishedAt.localeCompare(a.finishedAt))
        .slice(0, HISTORY_LIMIT);
}
