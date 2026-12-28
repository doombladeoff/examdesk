import Link from "next/link";
import { CalendarDays, ChevronRight, ClipboardList, Ticket } from "lucide-react";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { PageStack } from "@/components/ui/layout/page-header";
import { StatusPill } from "@/components/ui/feedback/status-pill";
import { Typography } from "@/components/ui/typography";
import { getTranslator } from "@/i18n/server";
import type { StudentAssignment } from "@/lib/exams/exams";
import type { Student } from "@/types/student";
import { formatSchedule } from "@/utils/exams/schedule";
import { StudentHeader } from "./student-header";
import styles from "./student-exam-list.module.css";

/** Личный кабинет студента: кто вошёл и какие экзамены назначены. */
export async function StudentExamList({ student, groups, exams }: { student: Student; groups: string[]; exams: StudentAssignment[] }) {
    const { t, locale } = await getTranslator();
    // Идущие экзамены первыми: ради них сюда и заходят
    const sorted = [...exams].sort((a, b) => Number(b.active) - Number(a.active));

    const dates = new Map(sorted.map(exam => [exam.id, formatSchedule(exam.schedule, locale)]));

    return (
        <PageStack>
            <StudentHeader student={student} groups={groups} exams={exams} />

            <section className={styles.exams} aria-labelledby="exams-title">
                <Typography type="h4" as="h2" id="exams-title">{t("home.exams")}</Typography>
                {sorted.length
                    ? (
                            <ul className={styles.list}>
                                {sorted.map(exam => (
                                    <li key={exam.id}>
                                        <Link className={styles.exam} href={`/student/exam/${exam.id}`}>
                                            <span className={styles.examText}>
                                                <span className={styles.examTitle}>
                                                    <span className={styles.examName}>{exam.name}</span>
                                                    {(dates.get(exam.id) || exam.student.ticketNumber !== null) && (
                                                        <span className={styles.meta}>
                                                            {dates.get(exam.id) && (
                                                                <span>
                                                                    <CalendarDays aria-hidden />
                                                                    {dates.get(exam.id)}
                                                                </span>
                                                            )}
                                                            {exam.student.ticketNumber !== null && (
                                                                <span>
                                                                    <Ticket aria-hidden />
                                                                    {t("home.cabinet.ticket", { n: exam.student.ticketNumber })}
                                                                </span>
                                                            )}
                                                        </span>
                                                    )}
                                                </span>
                                                <StatusPill tone={exam.active ? "ok" : "neutral"}>
                                                    {t(exam.active ? "home.examActive" : "home.examInactive")}
                                                </StatusPill>
                                            </span>
                                            <ChevronRight className={styles.arrow} size={18} aria-hidden />
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )
                    : (
                            <div className="card">
                                <EmptyState icon={ClipboardList} title={t("home.noExams")}>{t("home.noExamsStudent")}</EmptyState>
                            </div>
                        )}
            </section>
        </PageStack>
    );
}
