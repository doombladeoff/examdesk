"use client";

import { CalendarDays, CircleAlert, CircleCheck, Clock3, FileText, GraduationCap, Users } from "lucide-react";
import { ElapsedTime } from "@/components/ui/data/elapsed-time";
import { LocalTime } from "@/components/ui/data/local-time";
import { HoverCard } from "@/components/ui/overlay/hover-card";
import { useI18n } from "@/i18n/client";
import { formatDuration } from "@/utils/date/date";
import { formatSchedule } from "@/utils/exams/schedule";
import type { ExamListItem } from "./exam-list";
import styles from "./exam-details.module.css";

/** Плашки под названием экзамена. Кратко видно сразу, подробности при наведении или нажатии. */
export function ExamDetails({ exam }: { exam: ExamListItem }) {
    const { t, locale } = useI18n();
    const schedule = formatSchedule(exam.schedule, locale);

    return (
        <div className={styles.details}>
            {exam.students.total > 0 && <Students exam={exam} />}
            <Tickets exam={exam} />
            {exam.graded && (
                <span className={styles.schedule}>
                    <GraduationCap aria-hidden />
                    {t("home.grades.chip", { n: exam.graded.count, total: exam.students.total })}
                </span>
            )}
            <History exam={exam} />
            {schedule && (
                <span className={styles.schedule}>
                    <CalendarDays aria-hidden />
                    {schedule}
                </span>
            )}
        </div>
    );
}

function Students({ exam: { students: { total, groups } } }: { exam: ExamListItem }) {
    const { t, plural } = useI18n();
    const named = groups.filter(group => group.name).length;

    return (
        <HoverCard
            title={t("home.examByGroup")}
            trigger={(
                <>
                    <Users aria-hidden />
                    <span>
                        {plural("home.studentsPlural", total)}
                        {named > 0 && `, ${plural("home.groupsPlural", named)}`}
                    </span>
                </>
            )}
        >
            <ul className={styles.rows}>
                {groups.map(group => (
                    <li key={group.name}>
                        <span className={styles.label}>{group.name || t("home.noGroup")}</span>
                        <span className={styles.number}>{group.total}</span>
                    </li>
                ))}
            </ul>
        </HoverCard>
    );
}

function Tickets({ exam }: { exam: ExamListItem }) {
    const { t } = useI18n();
    const { students: { total, withoutTicket, missing }, ticketSet, ticketsHref } = exam;
    const done = total - withoutTicket;
    const hidden = withoutTicket - missing.length;
    if (!total && !ticketsHref) return null;

    return (
        <HoverCard
            title={t("home.examTicketsTitle")}
            className={withoutTicket ? styles.warn : undefined}
            trigger={(
                <>
                    {total === 0 ? <FileText aria-hidden /> : withoutTicket ? <CircleAlert aria-hidden /> : <CircleCheck className={styles.done} aria-hidden />}
                    <span>{total ? t("home.examTicketsReady", { done, total }) : ticketSet || t("home.examTickets")}</span>
                </>
            )}
        >
            {total > 0 && (
                <>
                    <div className={styles.bar} data-full={!withoutTicket} aria-hidden>
                        <span style={{ width: `${done / total * 100}%` }} />
                    </div>
                    {withoutTicket === 0
                        ? <div className={styles.note}>{t("home.examAllTickets")}</div>
                        : (
                                <>
                                    <div className={styles.note}>{t("home.examWithoutTicket", { n: withoutTicket })}</div>
                                    <ul className={styles.names}>
                                        {missing.map((name, index) => <li key={index}>{name || t("shell.alerts.unnamed")}</li>)}
                                        {hidden > 0 && <li className={styles.note}>{t("home.examMore", { n: hidden })}</li>}
                                    </ul>
                                </>
                            )}
                </>
            )}
            {ticketsHref && (
                <a className={styles.file} href={ticketsHref} target="_blank" rel="noreferrer">
                    <FileText aria-hidden />
                    {ticketSet || t("home.examTickets")}
                </a>
            )}
        </HoverCard>
    );
}

function History({ exam: { active, createdAt, startedAt, finishedAt, schedule } }: { exam: ExamListItem }) {
    const { t, locale } = useI18n();
    const running = active && startedAt;
    const latest = finishedAt || createdAt;
    // У назначенного экзамена важна дата проведения, она стоит рядом
    if (!running && (!latest || (!finishedAt && schedule.date))) return null;
    // После повторного запуска в базе остаётся время прошлого завершения
    const finished = !active && finishedAt;
    const duration = finished && startedAt ? Date.parse(finished) - Date.parse(startedAt) : 0;

    return (
        <HoverCard
            title={t("home.examHistory")}
            className={running ? styles.running : undefined}
            trigger={(
                <>
                    <Clock3 aria-hidden />
                    <span>
                        {t(running ? "home.examRunning" : finishedAt ? "home.examFinishedAt" : "home.examCreatedAt")}
                        {" "}
                        {running ? <ElapsedTime since={startedAt} /> : <LocalTime iso={latest!} />}
                    </span>
                </>
            )}
        >
            <ul className={styles.rows}>
                {createdAt && (
                    <li>
                        <span className={styles.label}>{t("home.examCreatedAt")}</span>
                        <LocalTime iso={createdAt} />
                    </li>
                )}
                {startedAt && (
                    <li>
                        <span className={styles.label}>{t("home.examStartedAt")}</span>
                        <LocalTime iso={startedAt} />
                    </li>
                )}
                {finished && (
                    <li>
                        <span className={styles.label}>{t("home.examFinishedAt")}</span>
                        <LocalTime iso={finished} />
                    </li>
                )}
                {duration > 0 && (
                    <li>
                        <span className={styles.label}>{t("home.examDuration")}</span>
                        <span>{formatDuration(duration, locale)}</span>
                    </li>
                )}
            </ul>
        </HoverCard>
    );
}
