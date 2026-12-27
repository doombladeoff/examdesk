import Link from "next/link";
import { CalendarDays, ChevronRight, ClipboardList, GraduationCap } from "lucide-react";
import profile from "@/components/profile/profile.module.css";
import { Avatar } from "@/components/ui/data/avatar";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { PageStack } from "@/components/ui/layout/page-header";
import { StatusPill } from "@/components/ui/feedback/status-pill";
import { Typography } from "@/components/ui/typography";
import { getTranslator } from "@/i18n/server";
import type { Exam } from "@/lib/exams/exams";
import type { Student } from "@/types/student";
import { formatSchedule } from "@/utils/exams/schedule";
import styles from "./student-exam-list.module.css";

/** Личный кабинет студента: кто вошёл и какие экзамены назначены. */
export async function StudentExamList({ student, groups, exams }: { student: Student; groups: string[]; exams: Exam[] }) {
    const { t, locale } = await getTranslator();
    // Идущие экзамены первыми: ради них сюда и заходят
    const sorted = [...exams].sort((a, b) => Number(b.active) - Number(a.active));

    const dates = new Map(sorted.map(exam => [exam.id, formatSchedule(exam.schedule, locale)]));

    return (
        <PageStack>
            <header className={styles.identity}>
                <Avatar name={student.name} email={student.email} photo={student.photo} eager />
                <div className={styles.identityText}>
                    <Typography type="h1" className={styles.name}>{student.name || t("profile.noName")}</Typography>
                    <Typography type="body-sm" color="muted" className={styles.email}>
                        {student.email}
                    </Typography>
                    {groups.length > 0 && (
                        <ul className={styles.groups} aria-label={t("profile.groupSelf")}>
                            {groups.map(group => (
                                <li key={group} className={profile.chip}>
                                    <GraduationCap aria-hidden />
                                    {group}
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </header>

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
                                                    {dates.get(exam.id) && (
                                                        <span className={styles.when}>
                                                            <CalendarDays aria-hidden />
                                                            {dates.get(exam.id)}
                                                        </span>
                                                    )}
                                                </span>
                                                <StatusPill tone={exam.active ? "ok" : "neutral"}>
                                                    {t(exam.active ? "home.examActive" : "home.examInactive")}
                                                </StatusPill>
                                            </span>
                                            <ChevronRight className={styles.arrow} size={20} aria-hidden />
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
