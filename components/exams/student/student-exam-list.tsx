import Link from "next/link";
import { CalendarDays, ChevronRight, ClipboardList, Ticket } from "lucide-react";
import { StudentGrades } from "@/components/grades/student-grades";
import { LocalTime } from "@/components/ui/data/local-time";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { PageStack } from "@/components/ui/layout/page-header";
import { StatusPill } from "@/components/ui/feedback/status-pill";
import { Typography } from "@/components/ui/typography";
import { getTranslator } from "@/i18n/server";
import type { StudentGrade } from "@/lib/grades/grades";
import type { StudentAssignment } from "@/lib/exams/exams";
import type { Student } from "@/types/student";
import { dayInKyiv } from "@/utils/date/calendar";
import { currentExams, finishedExams } from "@/utils/exams/plan-exams";
import { formatSchedule } from "@/utils/exams/schedule";
import { StudentHeader } from "./student-header";
import styles from "./student-exam-list.module.css";

type Props = {
    student: Student;
    groups: string[];
    exams: StudentAssignment[];
    grades: StudentGrade[];
    /** Начало адреса страницы экзамена. */
    examPath: string;
};

/** Личный кабинет студента: кто вошёл, какие экзамены его ждут и какие уже прошли. */
export async function StudentExamList({ student, groups, exams, grades, examPath }: Props) {
    const { t } = await getTranslator();
    const today = dayInKyiv(new Date());
    const current = currentExams(exams, today);
    const finished = finishedExams(exams, today);

    return (
        <PageStack>
            <StudentHeader student={student} groups={groups} exams={current} examPath={examPath} />

            <section className={styles.exams} aria-labelledby="exams-title">
                <Typography type="h4" as="h2" id="exams-title">{t("home.exams")}</Typography>
                {current.length
                    ? <ul className={styles.list}>{current.map(exam => <ExamRow key={exam.id} exam={exam} examPath={examPath} />)}</ul>
                    : (
                            <div className="card">
                                <EmptyState icon={ClipboardList} title={t("home.noExams")}>{t("home.noExamsStudent")}</EmptyState>
                            </div>
                        )}
            </section>
            {finished.length > 0 && (
                <section className={styles.exams} aria-labelledby="finished-title">
                    <Typography type="h4" as="h2" id="finished-title">{t("home.finishedExams")}</Typography>
                    <ul className={styles.list}>{finished.map(exam => <ExamRow key={exam.id} exam={exam} examPath={examPath} finished />)}</ul>
                </section>
            )}
            {grades.length > 0 && <StudentGrades grades={grades} />}
        </PageStack>
    );
}

async function ExamRow({ exam: { id, name, active, schedule, finishedAt, student: { ticketNumber } }, examPath, finished = false }: { exam: StudentAssignment; examPath: string; finished?: boolean }) {
    const { t, locale } = await getTranslator();
    // У прошедшего экзамена важно, когда он был на самом деле, а не на когда его назначали
    const date = finished ? <LocalTime iso={finishedAt!} /> : formatSchedule(schedule, locale);

    return (
        <li>
            <Link className={styles.exam} href={`${examPath}/${id}`}>
                <span className={styles.examText}>
                    <span className={styles.examTitle}>
                        <span className={styles.examName}>{name}</span>
                        {(date || ticketNumber !== null) && (
                            <span className={styles.meta}>
                                {date && (
                                    <span>
                                        <CalendarDays aria-hidden />
                                        {date}
                                    </span>
                                )}
                                {ticketNumber !== null && (
                                    <span>
                                        <Ticket aria-hidden />
                                        {t("home.cabinet.ticket", { n: ticketNumber })}
                                    </span>
                                )}
                            </span>
                        )}
                    </span>
                    <StatusPill tone={active ? "ok" : "neutral"}>
                        {t(active ? "home.examActive" : finished ? "home.examFinished" : "home.examInactive")}
                    </StatusPill>
                </span>
                <ChevronRight className={styles.arrow} size={18} aria-hidden />
            </Link>
        </li>
    );
}
