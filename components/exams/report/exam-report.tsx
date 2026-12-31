import { FileText, UserX } from "lucide-react";
import type { RunGrades } from "@/components/grades/use-grades";
import { ProfileRow } from "@/components/profile/profile-row";
import profile from "@/components/profile/profile.module.css";
import { LocalTime } from "@/components/ui/data/local-time";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { PageHeader } from "@/components/ui/layout/page-header";
import { Section } from "@/components/ui/layout/section";
import { getTranslator } from "@/i18n/server";
import { rosterTable } from "@/lib/grades/grade-tables";
import { parseTicketLink } from "@/lib/tickets/ticket-link";
import type { ExamRunReport, RunPerson } from "@/types/exam-run";
import type { GradeTable } from "@/types/grade-table";
import { formatDuration } from "@/utils/date/date";
import { listRunEvents } from "@/utils/exams/run-events";
import { formatSchedule } from "@/utils/exams/schedule";
import { ReportTabs } from "./report-tabs";
import { RunEvents } from "./run-events";
import styles from "./exam-report.module.css";

type Props = {
    report: ExamRunReport;
    grades: RunGrades;
    table: GradeTable | null;
};

/** Проведённый экзамен: студенты с оценками, таблица оценок, сведения и ход по минутам. */
export async function ExamReport({ report: { run, schedule, ticketUrl, students }, grades, table }: Props) {
    const { t, locale } = await getTranslator();
    const { name, startedAt, finishedAt, startedBy, finishedBy } = run;
    const duration = startedAt ? Date.parse(finishedAt) - Date.parse(startedAt) : 0;
    const share = (test: (student: NonNullable<typeof students>[number]) => unknown) =>
        students ? t("home.report.share", { n: students.filter(test).length, total: students.length }) : "—";
    const person = (value: RunPerson | null) => value ? value.name || value.email : t("home.history.unknown");
    const groups = [...new Set(students?.map(student => student.group).filter(Boolean))].sort((a, b) => a.localeCompare(b, "uk", { numeric: true }));
    const planned = schedule && formatSchedule(schedule, locale);
    const ticketsHref = ticketUrl ? parseTicketLink(ticketUrl)?.href : null;

    const aside = (
        <>
            <Section id="report-details" title={t("home.report.details")}>
                <dl className={profile.card}>
                    {startedAt && <ProfileRow label={t("home.report.startedAt")}><LocalTime iso={startedAt} /></ProfileRow>}
                    <ProfileRow label={t("home.report.finishedAt")}><LocalTime iso={finishedAt} /></ProfileRow>
                    {duration > 0 && <ProfileRow label={t("home.examDuration")}>{formatDuration(duration, locale)}</ProfileRow>}
                    {planned && <ProfileRow label={t("home.report.planned")}>{planned}</ProfileRow>}
                    <ProfileRow label={t("home.report.startedBy")}>{person(startedBy)}</ProfileRow>
                    <ProfileRow label={t("home.report.finishedBy")}>{person(finishedBy)}</ProfileRow>
                    {!students && run.students !== null && <ProfileRow label={t("home.report.students")}>{run.students}</ProfileRow>}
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
        </>
    );

    return (
        <>
            <PageHeader title={name} hint={<LocalTime iso={startedAt ?? finishedAt} />} />
            {students
                ? <ReportTabs name={name} students={students} grades={grades} table={table} roster={rosterTable(students)} aside={aside} />
                : (
                        <div className={profile.layout}>
                            <div className={profile.column}>
                                <Section id="report-students" title={t("home.report.students")}>
                                    <div className={profile.card}>
                                        <EmptyState icon={UserX} title={t("home.report.lost")}>{t("home.report.lostText")}</EmptyState>
                                    </div>
                                </Section>
                            </div>
                            <div className={profile.column}>{aside}</div>
                        </div>
                    )}
        </>
    );
}
