import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { listExams } from "@/lib/exams";
import { Messages } from "@/i18n/messages-provider";
import { ExamList } from "@/components/exams/exam-list";
import styles from "@/components/exams/exams.module.css";

export default async function ExamPage() {
    const session = await getSession();
    if (!session?.isAdmin) redirect("/");
    const exams = await listExams();
    return (
        <Messages ns={["home", "shell", "common"]}>
            <div className={styles.page}>
                <ExamList exams={exams} />
            </div>
        </Messages>
    );
}
