import Link from "next/link";
import { ChevronRight, CircleAlert } from "lucide-react";
import { Section } from "@/components/ui/layout/section";
import { getTranslator } from "@/i18n/server";
import type { AttentionExam } from "./load-overview";
import styles from "./overview.module.css";

const MAX_ROWS = 5;

/** Экзамены, в которых что-то нужно исправить до начала. Строка ведёт в форму, где это исправляется. */
export async function AttentionList({ exams }: { exams: AttentionExam[] }) {
    const { t } = await getTranslator();
    const text = ({ problems }: AttentionExam) => [
        problems.overdue && t("home.overview.problems.overdue"),
        problems.noStudents && t("home.overview.problems.noStudents"),
        problems.withoutEmail > 0 && t("home.overview.problems.withoutEmail", { n: problems.withoutEmail }),
        problems.withoutTicket > 0 && t("home.overview.problems.withoutTicket", { n: problems.withoutTicket }),
        problems.repeated.length > 0 && t("home.overview.problems.repeated", { tickets: problems.repeated.join(", ") }),
    ].filter(Boolean).join(" · ");

    return (
        <Section id="attention-title" title={t("home.overview.attention")}>
            <ul className={styles.list}>
                {exams.slice(0, MAX_ROWS).map(exam => (
                    <li key={exam.id}>
                        <Link className={styles.row} href={`/exam/${exam.id}/edit`} prefetch={false}>
                            <CircleAlert className={styles.warn} strokeWidth={1.75} aria-hidden />
                            <span className={styles.text}>
                                <span className={styles.name}>{exam.name}</span>
                                <span className={styles.note}>{text(exam)}</span>
                            </span>
                            <ChevronRight className={styles.arrow} size={18} aria-hidden />
                        </Link>
                    </li>
                ))}
                {exams.length > MAX_ROWS && (
                    <li><Link className={styles.more} href="/exam">{t("home.overview.more", { n: exams.length - MAX_ROWS })}</Link></li>
                )}
            </ul>
        </Section>
    );
}
