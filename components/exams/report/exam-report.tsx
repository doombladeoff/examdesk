import Link from "next/link";
import { FileSpreadsheet, FileText, Hourglass, LogIn, UserX, Users } from "lucide-react";
import type { RunGrades } from "@/components/grades/use-grades";
import { StudentProgress } from "@/components/exams/progress/student-progress";
import { ProfileRow } from "@/components/profile/profile-row";
import { ProfileStats } from "@/components/profile/profile-stats";
import profile from "@/components/profile/profile.module.css";
import { LocalTime } from "@/components/ui/data/local-time";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { PageHeader } from "@/components/ui/layout/page-header";
import { Section } from "@/components/ui/layout/section";
import { getTranslator } from "@/i18n/server";
import type { ExamRunReport, RunPerson } from "@/types/exam-run";
import { formatDuration } from "@/utils/date/date";
import { listRunEvents } from "@/utils/exams/run-events";
import { formatSchedule } from "@/utils/exams/schedule";
import { parseTicketLink } from "@/lib/tickets/ticket-link";
import { RunEvents } from "./run-events";
import styles from "./exam-report.module.css";

/** Проведённый экзамен: итоги, сведения, студенты и ход по минутам. */
export async function ExamReport({ report: { run, schedule, ticketUrl, students }, grades }: { report: ExamRunReport; grades: RunGrades }) {
    const { t, locale } = await getTranslator();
    const { name, startedAt, finishedAt, startedBy, finishedBy } = run;
    const duration = startedAt ? Date.parse(finishedAt) - Date.parse(startedAt) : 0;
    const total = students?.length ?? run.students;
    const share = (test: (student: NonNullable<typeof students>[number]) => unknown) =>
        students ? t("home.report.share", { n: students.filter(test).length, total: students.length }) : "—";
    const person = (value: RunPerson | null) => value ? value.name || value.email : t("home.history.unknown");
    const groups = [...new Set(students?.map(student => student.group).filter(Boolean))].sort((a, b) => a.localeCompare(b, "uk", { numeric: true }));
    const planned = schedule && formatSchedule(schedule, locale);
    const ticketsHref = ticketUrl ? parseTicketLink(ticketUrl)?.href : null;

    return (
        <>
            <PageHeader
                title={name}
                hint={<LocalTime iso={startedAt ?? finishedAt} />}
                action={students && (
                    <Link href={`/exam/runs/${encodeURIComponent(run.id)}/table`} prefetch={false} className="btn btn-secondary">
                        <FileSpreadsheet size={16} aria-hidden />
                        {t("home.table.title")}
                    </Link>
                )}
            />
            <ProfileStats
                items={[
                    { icon: Users, label: t("home.report.students"), value: total ?? "—" },
                    { icon: LogIn, label: t("home.live.entered"), value: share(student => student.enteredAt) },
                    { icon: FileText, label: t("home.live.opened"), value: share(student => student.openedAt) },
                    { icon: Hourglass, label: t("home.examDuration"), value: duration > 0 ? formatDuration(duration, locale) : "—" },
                ]}
            />
            <div className={profile.layout}>
                <div className={profile.column}>
                    <Section id="report-students" title={t("home.report.students")}>
                        {students
                            ? <StudentProgress students={students} byEmail={new Map(students.map(student => [student.email, student]))} finished grades={grades} />
                            : (
                                    <div className={profile.card}>
                                        <EmptyState icon={UserX} title={t("home.report.lost")}>{t("home.report.lostText")}</EmptyState>
                                    </div>
                                )}
                    </Section>
                </div>
                <div className={profile.column}>
                    <Section id="report-details" title={t("home.report.details")}>
                        <dl className={profile.card}>
                            {startedAt && <ProfileRow label={t("home.report.startedAt")}><LocalTime iso={startedAt} /></ProfileRow>}
                            <ProfileRow label={t("home.report.finishedAt")}><LocalTime iso={finishedAt} /></ProfileRow>
                            {planned && <ProfileRow label={t("home.report.planned")}>{planned}</ProfileRow>}
                            <ProfileRow label={t("home.report.startedBy")}>{person(startedBy)}</ProfileRow>
                            <ProfileRow label={t("home.report.finishedBy")}>{person(finishedBy)}</ProfileRow>
                            {groups.length > 0 && <ProfileRow label={t("home.report.groups")}>{groups.join(", ")}</ProfileRow>}
                            {students && <ProfileRow label={t("home.report.withTicket")}>{share(student => student.ticketNumber !== null)}</ProfileRow>}
                            {ticketsHref && (
                                <ProfileRow label={t("home.report.tickets")}>
                                    <a className={styles.file} href={ticketsHref} target="_blank" rel="noreferrer">
                                        <FileText size={16} aria-hidden />
                                        {t("home.examTickets")}
                                    </a>
                                </ProfileRow>
                            )}
                        </dl>
                    </Section>
                    <RunEvents events={listRunEvents(run, students ?? [])} />
                </div>
            </div>
        </>
    );
}
