import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getVerifiedSession } from "@/lib/session";
import { getExamForEditing } from "@/lib/exams";
import { Messages } from "@/i18n/messages-provider";
import { getTranslator } from "@/i18n/server";
import { Typography } from "@/components/ui/typography";
import { CreateExamForm } from "@/components/exams/create-exam-form";
import styles from "@/components/exams/exams.module.css";

export default async function EditExamPage({ params }: { params: Promise<{ id: string }> }) {
    if (!(await getVerifiedSession())?.isAdmin) redirect("/");
    const { id } = await params;
    const exam = await getExamForEditing(id);
    if (!exam) notFound();
    const { t } = await getTranslator();
    return (
        <Messages ns={["home", "assign"]}>
            <div className={styles.page}>
                <Link href="/exam" className={`btn btn-tertiary ${styles.backLink}`}>
                    <ArrowLeft size={16} aria-hidden />
                    {t("home.backExams")}
                </Link>
                <Typography type="h1">{t("home.editExam")}</Typography>
                <CreateExamForm initial={exam} />
            </div>
        </Messages>
    );
}
