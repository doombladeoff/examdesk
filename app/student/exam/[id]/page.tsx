import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { after } from "next/server";
import { StudentHome } from "@/components/students/home/student-home";
import { ExamAvailability } from "@/components/students/student-profile/exam-availability";
import { BackLink } from "@/components/ui/layout/back-link";
import { PageStack } from "@/components/ui/layout/page-header";
import { Messages } from "@/i18n/messages-provider";
import { getTranslator } from "@/i18n/server";
import { recordActivity } from "@/lib/exams/exam-activity";
import { findExamStudent } from "@/lib/exams/exams";
import { getSession, verifiedEmail } from "@/lib/auth/session";
import { dayInKyiv } from "@/utils/date/calendar";
import { isFinished } from "@/utils/exams/plan-exams";

export async function generateMetadata(): Promise<Metadata> {
    const { t } = await getTranslator();
    return { title: t("home.examTitle") };
}

export default async function StudentExamPage({ params }: { params: Promise<{ id: string }> }) {
    const session = await getSession();
    if (!session) redirect("/login");
    const { id } = await params;
    const assignment = await findExamStudent(id, verifiedEmail(session));
    if (!assignment) notFound();
    const { exam, student } = assignment;
    const { t } = await getTranslator();
    // Кто ждал начала на этой странице, тоже попадает сюда: при запуске она обновляется сама
    if (exam.active && !session.isAdmin) after(() => recordActivity(exam, student.email, "enter"));

    return (
        <Messages ns={["home", "profile"]}>
            <PageStack>
                <BackLink href="/">{t("home.exams")}</BackLink>
                <ExamAvailability
                    key={exam.id}
                    initial={{ active: exam.active, finished: isFinished(exam, dayInKyiv(new Date())), name: exam.name, revision: exam.revision }}
                    assignedName={exam.name}
                    examId={exam.id}
                >
                    {/* Пока экзамен не идёт, ссылка на билет в браузер не попадает */}
                    <StudentHome schedule={exam.schedule} ticketHidden={!exam.active} student={{ ...student, ticketUrl: exam.active ? student.ticketUrl : null }} />
                </ExamAvailability>
            </PageStack>
        </Messages>
    );
}
