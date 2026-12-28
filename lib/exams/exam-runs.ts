import "server-only";
import { FieldValue, type DocumentData, type Transaction } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin-db";
import { listFinishedExams, readExam, type Exam } from "@/lib/exams/exams";
import type { ExamRun, RunPerson } from "@/types/exam-run";
import { toDate } from "@/utils/date/date";

export const RUNS_COLLECTION = "examRuns";
/** Вместо id проведения в экзамене, запись о котором убрали из истории. */
export const HIDDEN_RUN = "hidden";
export const RUNS_PAGE_SIZE = 12;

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

function toRun(id: string, data: DocumentData): ExamRun {
    return {
        id,
        name: typeof data.name === "string" ? data.name : "",
        startedAt: toDate(data.startedAt)?.toISOString() ?? null,
        finishedAt: toDate(data.finishedAt)!.toISOString(),
        startedBy: readPerson(data.startedBy),
        finishedBy: readPerson(data.finishedBy),
        students: typeof data.students === "number" ? data.students : null,
    };
}

/** Проведение, которое записано только в самом экзамене: его id и есть id экзамена. */
function toEarlierRun({ id, name, startedAt, finishedAt }: Exam): ExamRun {
    return { id, name, startedAt, finishedAt: finishedAt!, startedBy: null, finishedBy: null, students: null };
}

/** Завершённое проведение и экзамен, к которому оно относится. */
export async function findExamRun(id: string): Promise<{ run: ExamRun; examId: string | null } | null> {
    const data = (await runs().doc(id).get()).data();
    if (data) return data.finishedAt ? { run: toRun(id, data), examId: typeof data.examId === "string" ? data.examId : null } : null;
    const exam = await readExam(id);
    return exam?.finishedAt && !exam.active && !exam.runId ? { run: toEarlierRun(exam), examId: id } : null;
}

/** Страница завершённых проведений, новые сверху. Несуществующая страница заменяется ближайшей. */
export async function listExamRuns(requestedPage: number): Promise<{ runs: ExamRun[]; page: number; pages: number }> {
    // Сравнение с датой отсеивает идущие проведения: у них finishedAt равен null
    const recorded = runs().where("finishedAt", ">", new Date(0)).orderBy("finishedAt", "desc");
    const [count, finished] = await Promise.all([recorded.count().get(), listFinishedExams()]);
    // Экзамены, завершённые до появления истории: время взято из самого экзамена
    const earlier = finished.filter(exam => !exam.runId).map(toEarlierRun);

    const pages = Math.max(1, Math.ceil((count.data().count + earlier.length) / RUNS_PAGE_SIZE));
    const page = Math.min(Math.max(1, Math.trunc(requestedPage) || 1), pages);
    const start = (page - 1) * RUNS_PAGE_SIZE;
    // Записи из экзаменов могут сдвинуть остальные не больше чем на своё количество: читаем с этим запасом
    const offset = Math.max(0, start - earlier.length);
    const snap = await recorded.offset(offset).limit(start + RUNS_PAGE_SIZE - offset).get();
    const merged = [...snap.docs.map(doc => toRun(doc.id, doc.data())), ...earlier]
        .sort((a, b) => b.finishedAt.localeCompare(a.finishedAt));
    return { runs: merged.slice(start - offset, start - offset + RUNS_PAGE_SIZE), page, pages };
}

/**
 * Завершённые экзамены, которые провёл этот человек, новые сверху. Как и в истории, это тот,
 * кто запустил экзамен, а если это неизвестно, то кто завершил.
 */
export async function listTeacherRuns(uid: string): Promise<ExamRun[]> {
    const [started, finished] = await Promise.all(["startedBy.uid", "finishedBy.uid"].map(field => runs().where(field, "==", uid).get()));
    return [...started.docs, ...finished.docs.filter(doc => !doc.data().startedBy)]
        .filter(doc => doc.data().finishedAt)
        .map(doc => toRun(doc.id, doc.data()))
        .sort((a, b) => b.finishedAt.localeCompare(a.finishedAt));
}
