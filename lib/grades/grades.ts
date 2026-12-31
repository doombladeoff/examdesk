import "server-only";
import type { DocumentData } from "firebase-admin/firestore";
import { HIDDEN_RUN } from "@/lib/exams/exam-runs";
import type { Exam } from "@/lib/exams/exams";
import { adminDb } from "@/lib/firebase/admin-db";
import type { Grade } from "@/types/grade";
import { toDate } from "@/utils/date/date";
import { isGradeValue } from "@/utils/grades/grades";
import { MAX_EMAIL, normalizeEmail } from "@/utils/validation/exam-validation";

/** Оценки хранятся отдельно от отчётов: очистка истории и удаление экзамена их не трогают. */
export const GRADES_COLLECTION = "examGrades";

const grades = () => adminDb().collection(GRADES_COLLECTION);

export const gradeKey = (runId: string, email: string) => `${runId}~${encodeURIComponent(normalizeEmail(email))}`;

export function toGrade(data: DocumentData): Grade {
    return {
        email: typeof data.email === "string" ? data.email : "",
        value: isGradeValue(data.value) ? data.value : null,
        published: data.published === true,
    };
}

/** Проведение, за которое ставят оценки: последнее у экзамена. null: экзамен не запускали или запись о нём скрыта. */
export function gradedRunId({ id, runId, finishedAt }: Pick<Exam, "id" | "runId" | "finishedAt">) {
    if (runId === HIDDEN_RUN) return null;
    // У проведений до появления истории своего id нет: им служит id экзамена
    return runId ?? (finishedAt ? id : null);
}

export async function listRunGrades(runId: string): Promise<Grade[]> {
    return (await grades().where("runId", "==", runId).get()).docs.map(doc => toGrade(doc.data()));
}

/** Сколько оценок поставлено. Подсчёт стоит одного чтения, а не чтения каждой оценки. */
export async function countRunGrades(runId: string) {
    return (await grades().where("runId", "==", runId).where("graded", "==", true).count().get()).data().count;
}

export type StudentGrade = { id: string; examId: string; examName: string; value: number; heldAt: string | null };

/** Оценки студента, последние экзамены первыми. publishedOnly: то, что можно показать ему самому. */
export async function listStudentGrades(email: string, { publishedOnly }: { publishedOnly: boolean }): Promise<StudentGrade[]> {
    const address = normalizeEmail(email);
    if (!address || address.length > MAX_EMAIL) return [];
    const snap = await grades().where("email", "==", address).get();
    return snap.docs
        .flatMap((doc) => {
            const data = doc.data();
            const { value, published } = toGrade(data);
            if (value === null || (publishedOnly && !published)) return [];
            return [{
                id: doc.id,
                examId: typeof data.examId === "string" ? data.examId : "",
                examName: typeof data.examName === "string" ? data.examName : "",
                value,
                heldAt: toDate(data.heldAt)?.toISOString() ?? null,
            }];
        })
        .sort((a, b) => (b.heldAt ?? "").localeCompare(a.heldAt ?? ""));
}
