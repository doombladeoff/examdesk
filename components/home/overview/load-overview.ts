import "server-only";
import { listActivity } from "@/lib/exams/exam-activity";
import { getExamStudents, type Exam } from "@/lib/exams/exams";
import type { ExamActivity } from "@/types/exam-activity";
import { findProblems, rankProblems, type ExamProblems } from "@/utils/exams/plan-exams";
import { summarizeStudents, type StudentsSummary } from "@/utils/exams/summarize-students";

export type RunningExam = Pick<Exam, "id" | "name" | "active" | "revision" | "startedAt"> & {
    total: number;
    /** Почты из списка: отметки убранных из него студентов не считаются. */
    emails: string[];
    activity: ExamActivity[];
    cursor: string;
};

export async function loadRunning(exams: Exam[]): Promise<RunningExam[]> {
    // Запас назад: отметка могла появиться, пока читался список
    const cursor = new Date(Date.now() - 10_000).toISOString();
    return Promise.all(exams.map(async (exam) => {
        const [students, activity] = await Promise.all([getExamStudents(exam), listActivity(exam)]);
        const { id, name, active, revision, startedAt } = exam;
        return { id, name, active, revision, startedAt, total: students.length, emails: students.map(student => student.email).filter(Boolean), activity, cursor };
    }));
}

export type AttentionExam = Pick<Exam, "id" | "name"> & { problems: ExamProblems };

export async function loadAttention(exams: Exam[], today: string): Promise<AttentionExam[]> {
    const checked = await Promise.all(exams.map(async exam => ({
        id: exam.id,
        name: exam.name,
        problems: findProblems(exam, await getExamStudents(exam), today),
    })));
    return rankProblems(checked.flatMap(({ problems, ...exam }) => problems ? [{ ...exam, problems }] : []));
}

export type UpcomingExam = Pick<Exam, "id" | "name" | "schedule"> & { students: StudentsSummary };

export async function loadUpcoming(exams: Exam[]): Promise<UpcomingExam[]> {
    return Promise.all(exams.map(async exam => ({
        id: exam.id,
        name: exam.name,
        schedule: exam.schedule,
        students: summarizeStudents(await getExamStudents(exam)),
    })));
}
