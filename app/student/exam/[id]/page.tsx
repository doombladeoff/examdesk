import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getSession } from "@/lib/session";
import { findExamStudent } from "@/lib/exams";
import { ExamAvailability } from "@/components/students/student-profile/exam-availability";
import { StudentHome } from "@/components/students/student-home";
import { Messages } from "@/i18n/messages-provider";
import { getTranslator } from "@/i18n/server";
import styles from "@/components/exams/exams.module.css";

export default async function StudentExamPage({ params }: { params: Promise<{ id: string }> }) {
    const session = await getSession();
    if (!session) redirect("/login");
    const { id } = await params;
    const assignment = await findExamStudent(id, session.emailVerified ? session.email ?? "" : "");
    if (!assignment) notFound();
    const { exam, student } = assignment;
    const { t } = await getTranslator();
    return (
        <Messages ns={["home", "profile"]}>
            <div className={styles.page}>
                <Link href="/" className={`btn btn-tertiary ${styles.backLink}`}>
                    <ArrowLeft size={16} aria-hidden />
                    {t("home.backExams")}
                </Link>
                <ExamAvailability key={exam.id} initial={{ active: exam.active, name: exam.name, revision: exam.revision }} assignedName={exam.name} examId={exam.id}>
                    <StudentHome ticketHidden={!exam.active} student={{ ...student, ticketUrl: exam.active ? student.ticketUrl : null, photo: session.picture }} />
                </ExamAvailability>
            </div>
        </Messages>
    );
}
