import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { StudentHome } from "@/components/students/home/student-home";
import { ExamAvailability } from "@/components/students/student-profile/exam-availability";
import { BackLink } from "@/components/ui/layout/back-link";
import { PageStack } from "@/components/ui/layout/page-header";
import { Messages } from "@/i18n/messages-provider";
import { getTranslator } from "@/i18n/server";
import { findExamStudent } from "@/lib/exams/exams";
import { getSession, verifiedEmail } from "@/lib/auth/session";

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

    return (
        <Messages ns={["home", "profile"]}>
            <PageStack>
                <BackLink href="/">{t("home.exams")}</BackLink>
                <ExamAvailability
                    key={exam.id}
                    initial={{ active: exam.active, name: exam.name, revision: exam.revision }}
                    assignedName={exam.name}
                    examId={exam.id}
                >
                    {/* Пока экзамен не идёт, ссылка на билет в браузер не попадает */}
                    <StudentHome ticketHidden={!exam.active} student={{ ...student, ticketUrl: exam.active ? student.ticketUrl : null }} />
                </ExamAvailability>
            </PageStack>
        </Messages>
    );
}
