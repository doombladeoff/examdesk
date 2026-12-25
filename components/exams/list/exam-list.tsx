"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { Archive, CircleAlert, ClipboardList, Clock3, Layers, Pencil, Play, Plus, Square, Ticket, Users } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { ElapsedTime } from "@/components/ui/data/elapsed-time";
import { LocalTime } from "@/components/ui/data/local-time";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { FormError } from "@/components/ui/forms/form-error";
import { PageHeader } from "@/components/ui/layout/page-header";
import { StatusPill } from "@/components/ui/feedback/status-pill";
import { Typography } from "@/components/ui/typography";
import { useI18n } from "@/i18n/client";
import { archiveExam, setExamStatus } from "@/lib/actions/exams";
import type { Exam } from "@/lib/exams/exams";
import type { StudentsSummary } from "@/utils/exams/summarize-students";
import { ConfirmAction } from "@/components/ui/overlay/confirm-action";
import { pollLeavesNow } from "@/components/tracking/leave-store";
import { CopyExam } from "./copy-exam";
import styles from "./exam-list.module.css";

export type ExamListItem = Pick<Exam, "id" | "name" | "active" | "createdAt" | "startedAt" | "finishedAt"> & {
    students: StudentsSummary;
    /** Ссылка на PDF с билетами. null: ссылка в экзамене испорчена. */
    ticketsHref: string | null;
    /** Название набора билетов с тем же PDF. */
    ticketSet: string | null;
};

export function ExamList({ exams }: { exams: ExamListItem[] }) {
    const { t } = useI18n();
    const create = (
        <Link className="btn btn-primary" href="/exam/create">
            <Plus size={18} aria-hidden />
            {t("home.createExam")}
        </Link>
    );

    return (
        <>
            <PageHeader
                title={t("home.exams")}
                action={(
                    <div className={styles.headActions}>
                        <Link className="btn btn-secondary" href="/exam/archive">
                            <Archive size={18} aria-hidden />
                            {t("home.archive")}
                        </Link>
                        {exams.length > 0 && create}
                    </div>
                )}
            />
            {exams.length
                ? <ul className={styles.list}>{exams.map(exam => <ExamRow key={exam.id} exam={exam} />)}</ul>
                : (
                        <div className="card">
                            <EmptyState icon={ClipboardList} title={t("home.noExams")} action={create}>
                                {t("home.noExamsHint")}
                            </EmptyState>
                        </div>
                    )}
        </>
    );
}

function ExamDetails({ exam }: { exam: ExamListItem }) {
    const { t } = useI18n();
    const { active, createdAt, startedAt, finishedAt, students, ticketsHref, ticketSet } = exam;

    return (
        <ul className={styles.details}>
            <li>
                <Users aria-hidden />
                {t("home.studentsCount", { n: students.total })}
            </li>
            {students.groups.length > 0 && (
                <li>
                    <Layers aria-hidden />
                    <span>{t("home.examGroups", { groups: students.groups.join(", ") })}</span>
                </li>
            )}
            {students.withoutTicket > 0 && (
                <li className={styles.warning}>
                    <CircleAlert aria-hidden />
                    {t("home.examWithoutTicket", { n: students.withoutTicket })}
                </li>
            )}
            {ticketsHref && (
                <li>
                    <Ticket aria-hidden />
                    <a href={ticketsHref} target="_blank" rel="noreferrer">{ticketSet || t("home.examTickets")}</a>
                </li>
            )}
            {active && startedAt
                ? (
                        <li>
                            <Clock3 aria-hidden />
                            <span>
                                {t("home.examRunning")}
                                {" "}
                                <ElapsedTime since={startedAt} />
                            </span>
                        </li>
                    )
                : (finishedAt || createdAt) && (
                        <li>
                            <Clock3 aria-hidden />
                            <span>
                                {t(finishedAt ? "home.examFinishedAt" : "home.examCreatedAt")}
                                {" "}
                                <LocalTime iso={(finishedAt || createdAt)!} />
                            </span>
                        </li>
                    )}
        </ul>
    );
}

function ExamRow({ exam }: { exam: ExamListItem }) {
    const { t } = useI18n();
    const router = useRouter();
    const reasonId = useId();
    const [failed, setFailed] = useState(false);
    const [pending, startTransition] = useTransition();
    const { active, students } = exam;
    // Без студентов запускать нечего, но идущий экзамен завершить можно всегда
    const empty = !active && students.total === 0;

    // Новое состояние приходит с сервера: действие обновляет страницу
    const toggle = () => startTransition(async () => {
        setFailed(false);
        try {
            await setExamStatus(exam.id, !active);
            pollLeavesNow();
        }
        catch {
            setFailed(true);
            // Список мог измениться в другой вкладке
            router.refresh();
        }
    });

    return (
        <li className={styles.row}>
            <div className={styles.summary}>
                <div className={styles.info}>
                    <Typography type="h5" as="h2" className={styles.name}>{exam.name}</Typography>
                    <StatusPill tone={active ? "ok" : "neutral"}>
                        {t(active ? "home.examActive" : exam.finishedAt ? "home.examFinished" : "home.examInactive")}
                    </StatusPill>
                </div>
                <ExamDetails exam={exam} />
            </div>

            <div className={styles.actions}>
                <Button
                    variant={active ? "danger" : "primary"}
                    className={styles.toggle}
                    isPending={pending}
                    disabled={empty}
                    aria-describedby={empty ? reasonId : undefined}
                    onClick={toggle}
                >
                    {!pending && (active ? <Square size={16} aria-hidden /> : <Play size={16} aria-hidden />)}
                    {t(active ? "home.finishExam" : "home.startExam")}
                </Button>
                <Link
                    href={`/exam/${exam.id}/edit`}
                    className="btn btn-ghost btn-icon"
                    aria-label={`${t("home.editExam")}: ${exam.name}`}
                    title={t("home.editExam")}
                >
                    <Pencil size={18} aria-hidden />
                </Link>
                <CopyExam exam={exam} disabled={pending} />
                <ConfirmAction
                    icon={Archive}
                    disabled={pending}
                    label={t("home.archiveExam")}
                    subject={exam.name}
                    title={t("home.archiveExamTitle")}
                    description={t(active ? "home.archiveExamActive" : "home.archiveExamDescription", { name: exam.name })}
                    error={t("home.archiveExamError")}
                    action={() => archiveExam(exam.id)}
                />
            </div>

            {empty && (
                <Typography type="body-sm" color="muted" className={styles.reason}>
                    <CircleAlert size={16} aria-hidden />
                    <span>
                        <span id={reasonId}>{t("home.startUnavailable")}</span>
                        {" "}
                        <Link href={`/exam/${exam.id}/edit`}>{t("home.addStudents")}</Link>
                    </span>
                </Typography>
            )}
            <div className={styles.error}><FormError>{failed && t("home.examError")}</FormError></div>
        </li>
    );
}
