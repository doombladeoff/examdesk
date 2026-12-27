"use server";

import { getSession, verifiedEmail } from "@/lib/auth/session";
import { recordActivity } from "@/lib/exams/exam-activity";
import { findExamStudent } from "@/lib/exams/exams";

/**
 * Студент открыл билет по внешней ссылке. Билет с Google Drive отдаёт наш сервер
 * и отмечает его сам, а о переходе на чужой сайт узнать можно только от страницы.
 */
export async function reportTicketOpened(examId: string) {
    const session = await getSession();
    if (!session || session.isAdmin || typeof examId !== "string") return;
    const assignment = await findExamStudent(examId, verifiedEmail(session));
    if (assignment?.exam.active) await recordActivity(assignment.exam, assignment.student.email, "open");
}
