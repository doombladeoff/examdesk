"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { Archive, CircleAlert, ClipboardList, ListChecks, Pencil, Play, Plus, Square } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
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
import { ExamDetails } from "./exam-details";
import { StartCheck } from "./start-check";
import { cn } from "@/utils/styles/cn";
import styles from "./exam-list.module.css";

export type ExamListItem = Pick<Exam, "id" | "name" | "active" | "createdAt" | "startedAt" | "finishedAt" | "schedule"> & {
    students: StudentsSummary;
    /** Ссылка на PDF с билетами. null: ссылка в экзамене испорчена. */
    ticketsHref: string | null;
    /** Название набора билетов с тем же PDF. */
    ticketSet: string | null;
};

/**
 * У ссылок списка выключена предзагрузка: она стоит двух запросов на ссылку, растёт вместе
 * с числом экзаменов, а данные страниц всё равно не загружает.
 */
export function ExamList({ exams }: { exams: ExamListItem[] }) {
    const { t } = useI18n();
    const create = (
        <Link className="btn btn-primary" href="/exam/create" prefetch={false}>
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
                        <Link className="btn btn-secondary" href="/exam/archive" prefetch={false}>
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

function ExamRow({ exam }: { exam: ExamListItem }) {
    const { t } = useI18n();
    const router = useRouter();
    const reasonId = useId();
    const [failed, setFailed] = useState(false);
    const [checking, setChecking] = useState(false);
    const [pending, startTransition] = useTransition();
    const { active, students } = exam;
    // Без студентов запускать нечего, но идущий экзамен завершить можно всегда
    const empty = !active && students.total === 0;

    // Новое состояние приходит с сервера: действие обновляет страницу
    const toggle = () => startTransition(async () => {
        setFailed(false);
        try {
            await setExamStatus(exam.id, !active);
            setChecking(false);
            pollLeavesNow();
        }
        catch {
            setFailed(true);
            // Список мог измениться в другой вкладке
            router.refresh();
        }
    });

    return (
        <li className={cn(styles.row, styles.exam)}>
            <span className={styles.mark} data-active={active} aria-hidden><ClipboardList /></span>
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
                    isPending={pending && !checking}
                    disabled={empty}
                    aria-describedby={empty ? reasonId : undefined}
                    onClick={() => {
                        setFailed(false);
                        if (active) toggle();
                        else setChecking(true);
                    }}
                >
                    {(!pending || checking) && (active ? <Square size={16} aria-hidden /> : <Play size={16} aria-hidden />)}
                    {t(active ? "home.finishExam" : "home.startExam")}
                </Button>
                {active && (
                    <Link
                        href={`/exam/${exam.id}/live`}
                        prefetch={false}
                        className={cn("btn btn-secondary", styles.live)}
                    >
                        <ListChecks size={16} aria-hidden />
                        {t("home.live.title")}
                    </Link>
                )}
                <Link
                    href={`/exam/${exam.id}/edit`}
                    prefetch={false}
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
                        <Link href={`/exam/${exam.id}/edit`} prefetch={false}>{t("home.addStudents")}</Link>
                    </span>
                </Typography>
            )}
            <div className={styles.error}><FormError>{failed && !checking && t("home.examError")}</FormError></div>
            {checking && (
                <StartCheck exam={exam} pending={pending} failed={failed} onClose={() => setChecking(false)} onStart={toggle} />
            )}
        </li>
    );
}
