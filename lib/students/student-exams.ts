import "server-only";
import { listArchivedExams, listExams, studentKey } from "@/lib/exams/exams";
import { adminDb } from "@/lib/firebase/admin-db";
import { MAX_EMAIL } from "@/utils/validation/exam-validation";

export type StudentExam = {
    id: string;
    name: string;
    active: boolean;
    archived: boolean;
    createdAt: string | null;
    startedAt: string | null;
    finishedAt: string | null;
    hasTickets: boolean;
    /** Как студент записан в списке этого экзамена. */
    student: { name: string; group: string; ticketNumber: number | null };
};

/** Экзамены, в списках которых есть студент: сначала текущие, затем архив. */
export async function listExamsOfStudent(email: string): Promise<StudentExam[]> {
    if (!email || email.length > MAX_EMAIL) return [];
    const [current, archived] = await Promise.all([listExams(), listArchivedExams()]);
    const exams = [...current, ...archived].filter(exam => !exam.deleting);
    if (!exams.length) return [];

    const db = adminDb();
    const docs = await db.getAll(...exams.map(exam =>
        db.collection("exam").doc(exam.id).collection("students").doc(studentKey(email, exam.studentVersion))));

    return exams.flatMap((exam, i) => {
        const data = docs[i].data();
        if (!data) return [];
        return [{
            id: exam.id,
            name: exam.name,
            active: exam.active,
            archived: exam.archivedAt !== null,
            createdAt: exam.createdAt,
            startedAt: exam.startedAt,
            finishedAt: exam.finishedAt,
            hasTickets: !!exam.ticketUrl,
            student: {
                name: typeof data.name === "string" ? data.name.trim() : "",
                group: typeof data.group === "string" ? data.group.trim() : "",
                ticketNumber: typeof data.ticketNumber === "number" ? data.ticketNumber : null,
            },
        }];
    });
}
