import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ViewNotice } from "@/components/students/cabinet/view-notice";
import { StudentHome } from "@/components/students/home/student-home";
import { ExamAvailability } from "@/components/students/student-profile/exam-availability";
import { PageStack } from "@/components/ui/layout/page-header";
import { Messages } from "@/i18n/messages-provider";
import { getTranslator } from "@/i18n/server";
import { findExamStudent } from "@/lib/exams/exams";
import { requireStudent } from "@/lib/students/require-student";
import { parseTicketLink } from "@/lib/tickets/ticket-link";
import { dayInKyiv } from "@/utils/date/calendar";
import { isFinished } from "@/utils/exams/plan-exams";
import { normalizeEmail } from "@/utils/validation/exam-validation";

export async function generateMetadata(): Promise<Metadata> {
    const { t } = await getTranslator();
    return { title: t("profile.view.title") };
}

/** Страница экзамена глазами студента. Билет здесь не открывается: для этого есть профиль. */
export default async function StudentExamViewPage({ params }: { params: Promise<{ id: string; examId: string }> }) {
    const { id, examId } = await params;
    const [{ t }, viewed] = await Promise.all([getTranslator(), requireStudent(id)]);
    const assignment = await findExamStudent(examId, normalizeEmail(viewed.email));
    if (!assignment) notFound();
    const { exam, student } = assignment;

    return (
        <Messages ns={["home", "profile"]}>
            <PageStack>
                <ViewNotice back={{ href: `/admin/students/${encodeURIComponent(id)}/view`, label: t("profile.view.cabinet") }}>
                    {t("profile.view.noticeExam")}
                </ViewNotice>
                <ExamAvailability
                    key={exam.id}
                    initial={{ active: exam.active, finished: isFinished(exam, dayInKyiv(new Date())), name: exam.name, revision: exam.revision }}
                    assignedName={exam.name}
                    examId={exam.id}
                >
                    {/* Без ссылки кнопка билета видна, но выключена. Нерабочую ссылку студент видит сообщением */}
                    <StudentHome
                        schedule={exam.schedule}
                        ticketHidden={!exam.active || !!parseTicketLink(student.ticketUrl)}
                        student={{ ...student, ticketUrl: null }}
                    />
                </ExamAvailability>
            </PageStack>
        </Messages>
    );
}
