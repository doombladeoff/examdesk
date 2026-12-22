import Link from "next/link";
import { ArrowUpRight, ClipboardList, GraduationCap } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Typography } from "@/components/ui/typography";
import { Messages } from "@/i18n/messages-provider";
import { getTranslator } from "@/i18n/server";
import type { Student } from "@/types/student";
import type { Exam } from "@/lib/exams";
import homeStyles from "@/components/students/student-home.module.css";
import styles from "./student-exam-list.module.css";

export async function StudentExamList({ student, exams }: { student: Student; exams: Exam[] }) {
    const { t } = await getTranslator();
    return (
        <Messages ns={["home", "profile"]}>
            <div className={homeStyles.home}>
                <header className={homeStyles.identity}>
                    <Avatar name={student.name} email={student.email} photo={student.photo} eager />
                    <div className={homeStyles.identityText}>
                        <Typography type="h1">{student.name || t("profile.noName")}</Typography>
                        {student.email && <Typography type="body-sm" color="muted">{student.email}</Typography>}
                    </div>
                    {student.group && (
                        <div className={homeStyles.group}>
                            <span className={homeStyles.groupIcon} aria-hidden><GraduationCap size={20} /></span>
                            <strong>{student.group}</strong>
                        </div>
                    )}
                </header>
                <section className={styles.list}>
                    <Typography type="h2" className={styles.title}>{t("home.exams")}</Typography>
                    {exams.length
                        ? (
                                <div className={styles.grid}>
                                    {exams.map(exam => (
                                        <Link className={styles.card} key={exam.id} href={`/student/exam/${exam.id}`}>
                                            <span className={styles.icon} aria-hidden><ClipboardList size={22} /></span>
                                            <div className={styles.content}>
                                                <Typography type="h4" as="h3">{exam.name}</Typography>
                                                <span className={styles.status} data-active={exam.active}>
                                                    <i aria-hidden />
                                                    {t(exam.active ? "home.examActive" : "home.examInactive")}
                                                </span>
                                            </div>
                                            <span className={styles.arrow} aria-hidden><ArrowUpRight size={18} /></span>
                                        </Link>
                                    ))}
                                </div>
                            )
                        : <Typography type="body" color="muted" className={styles.empty}>{t("home.noExams")}</Typography>}
                </section>
            </div>
        </Messages>
    );
}
