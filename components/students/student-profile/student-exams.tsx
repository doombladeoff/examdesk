import Link from "next/link";
import { AppWindow, ClipboardList, GraduationCap, Pencil, Ticket } from "lucide-react";
import profile from "@/components/profile/profile.module.css";
import { LocalTime } from "@/components/ui/data/local-time";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { StatusPill } from "@/components/ui/feedback/status-pill";
import { Section } from "@/components/ui/layout/section";
import { Typography } from "@/components/ui/typography";
import { getTranslator } from "@/i18n/server";
import type { StudentGrade } from "@/lib/grades/grades";
import type { StudentExam } from "@/lib/students/student-exams";
import { formatDuration } from "@/utils/date/date";
import type { AbsenceSummary } from "@/utils/tracking/summarize-absence";
import { OpenExamTicket } from "./open-exam-ticket";
import styles from "./student-profile.module.css";

type Props = { uid: string; exams: StudentExam[]; absence: ReadonlyMap<string, AbsenceSummary>; grades: StudentGrade[] };

/** Экзамены студента: номер билета, время и уходы из окна в каждом. */
export async function StudentExams({ uid, exams, absence, grades }: Props) {
    const { t } = await getTranslator();
    // Оценки идут от последнего проведения к первому: для экзамена нужна самая новая
    const gradeOf = (examId: string) => grades.find(grade => grade.examId === examId)?.value;

    return (
        <Section id="student-exams" title={t("profile.exams.title")}>
            <div className={profile.card}>
                {exams.length
                    ? (
                            <ul className={styles.exams}>
                                {exams.map(exam => <Row key={exam.id} uid={uid} exam={exam} absence={absence.get(exam.id)} grade={gradeOf(exam.id)} />)}
                            </ul>
                        )
                    : (
                            <EmptyState icon={ClipboardList} title={t("profile.exams.emptyTitle")}>
                                {t("profile.exams.emptyText")}
                            </EmptyState>
                        )}
            </div>
        </Section>
    );
}

async function Row({ uid, exam, absence, grade }: { uid: string; exam: StudentExam; absence?: AbsenceSummary; grade?: number }) {
    const { t, plural, locale } = await getTranslator();
    const { active, archived, student: { ticketNumber } } = exam;
    const [status, date] = active
        ? ["home.examStartedAt", exam.startedAt] as const
        : exam.finishedAt
            ? ["home.examFinishedAt", exam.finishedAt] as const
            : ["home.examCreatedAt", exam.createdAt] as const;

    return (
        <li className={styles.exam}>
            <div className={styles.examInfo}>
                <div className={styles.examHead}>
                    <Typography type="body" className={styles.examName}>{exam.name}</Typography>
                    <StatusPill tone={active ? "ok" : "neutral"}>
                        {t(archived ? "profile.exams.archived" : active ? "home.examActive" : exam.finishedAt ? "home.examFinished" : "home.examInactive")}
                    </StatusPill>
                </div>
                <div className={styles.examMeta}>
                    <span data-warn={ticketNumber == null || undefined}>
                        <Ticket aria-hidden />
                        {ticketNumber == null ? t("profile.exams.noTicket") : t("profile.exams.ticket", { n: ticketNumber })}
                    </span>
                    {grade !== undefined && (
                        <span>
                            <GraduationCap aria-hidden />
                            {t("profile.exams.grade", { n: grade })}
                        </span>
                    )}
                    {absence && (
                        <span>
                            <AppWindow aria-hidden />
                            {plural("profile.exams.leaves", absence.count)}
                            {absence.totalMs > 0 && `, ${formatDuration(absence.totalMs, locale)}`}
                        </span>
                    )}
                    {date && (
                        <span>
                            {t(status)}
                            {" "}
                            <LocalTime iso={date} />
                        </span>
                    )}
                </div>
            </div>
            {!archived && (
                <div className={styles.examActions}>
                    {ticketNumber != null && exam.hasTickets && <OpenExamTicket uid={uid} examId={exam.id} examName={exam.name} />}
                    <Link
                        href={`/exam/${exam.id}/edit`}
                        prefetch={false}
                        className="btn btn-ghost btn-icon"
                        aria-label={`${t("home.editExam")}: ${exam.name}`}
                        title={t("home.editExam")}
                    >
                        <Pencil size={18} aria-hidden />
                    </Link>
                </div>
            )}
        </li>
    );
}
