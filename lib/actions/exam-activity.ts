"use server";

import { getSession, verifiedEmail } from "@/lib/auth/session";
import { assertAdmin } from "@/lib/auth/guards";
import { currentDevice } from "@/lib/devices/current-device";
import { listActivity, recordActivity } from "@/lib/exams/exam-activity";
import { findExam, findExamStudent, getExamStudents } from "@/lib/exams/exams";
import { normalizeEmail } from "@/utils/validation/exam-validation";

/**
 * Студент открыл билет по внешней ссылке. Билет с Google Drive отдаёт наш сервер
 * и отмечает его сам, а о переходе на чужой сайт узнать можно только от страницы.
 */
export async function reportTicketOpened(examId: string) {
    const session = await getSession();
    if (!session || session.isAdmin || typeof examId !== "string") return;
    const assignment = await findExamStudent(examId, verifiedEmail(session));
    if (assignment?.exam.active) await recordActivity(assignment.exam, assignment.student.email, await currentDevice());
}

/** Сколько студентов из списка открыли билет: администратор видит это перед завершением экзамена. */
export async function countOpenedTickets(examId: string) {
    await assertAdmin();
    const exam = await findExam(examId);
    if (!exam) throw new Error("Exam not found");
    const [students, activity] = await Promise.all([getExamStudents(exam), listActivity(exam)]);
    const opened = new Set(activity.filter(item => item.openedAt).map(item => item.email));
    return { opened: students.filter(student => opened.has(normalizeEmail(student.email))).length, total: students.length };
}
