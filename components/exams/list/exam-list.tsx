"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { Archive, CircleAlert, ClipboardList, Copy, GraduationCap, ListChecks, Pencil, Play, Plus, Square } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { PageHeader } from "@/components/ui/layout/page-header";
import { Section } from "@/components/ui/layout/section";
import { StatusPill } from "@/components/ui/feedback/status-pill";
import { Typography } from "@/components/ui/typography";
import { useI18n } from "@/i18n/client";
import { archiveExam, setExamStatus } from "@/lib/actions/exams";
import type { Exam } from "@/lib/exams/exams";
import type { StudentsSummary } from "@/utils/exams/summarize-students";
import { ActionMenu } from "@/components/ui/overlay/action-menu";
import { ConfirmDialog } from "@/components/ui/overlay/confirm-dialog";
import { pollLeavesNow } from "@/components/tracking/leave-store";
import { FinishExam } from "@/components/exams/finish/finish-exam";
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
    /** Последнее проведение и сколько за него поставлено оценок. null: ставить их не за что. */
    graded: { runId: string; count: number } | null;
};

type Props = {
    /** Ждут проведения или идут сейчас. */
    current: ExamListItem[];
    finished: ExamListItem[];
};

/**
 * У ссылок списка выключена предзагрузка: она стоит двух запросов на ссылку, растёт вместе
 * с числом экзаменов, а данные страниц всё равно не загружает.
 */
export function ExamList({ current, finished }: Props) {
    const { t } = useI18n();
    const empty = !current.length && !finished.length;
    const create = (
        <Link className="btn btn-primary" href="/exam/create" prefetch={false}>
            <Plus size={16} aria-hidden />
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
                            <Archive size={16} aria-hidden />
                            {t("home.archive")}
                        </Link>
                        {!empty && create}
                    </div>
                )}
            />
            {empty && (
                <div className="card">
                    <EmptyState icon={ClipboardList} title={t("home.noExams")} action={create}>
                        {t("home.noExamsHint")}
                    </EmptyState>
                </div>
            )}
            {current.length > 0 && (
                <Section id="current-exams" title={t("home.currentExams")}>
                    <ul className={styles.list}>{current.map(exam => <ExamRow key={exam.id} exam={exam} />)}</ul>
                </Section>
            )}
            {finished.length > 0 && (
                <Section id="finished-exams" title={t("home.finishedExams")}>
                    <ul className={styles.list}>{finished.map(exam => <ExamRow key={exam.id} exam={exam} finished />)}</ul>
                </Section>
            )}
        </>
    );
}

function ExamRow({ exam, finished = false }: { exam: ExamListItem; finished?: boolean }) {
    const { t } = useI18n();
    const router = useRouter();
    const reasonId = useId();
    const [failed, setFailed] = useState(false);
    const [checking, setChecking] = useState(false);
    const [dialog, setDialog] = useState<"copy" | "archive" | "finish" | null>(null);
    const [pending, startTransition] = useTransition();
    const { active, students } = exam;
    // Без студентов запускать нечего, но идущий экзамен завершить можно всегда
    const empty = !active && students.total === 0;

    // Новое состояние приходит с сервера: действие обновляет страницу
    const start = () => startTransition(async () => {
        setFailed(false);
        try {
            await setExamStatus(exam.id, true);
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
                    <Typography type="h5" as="h3" className={styles.name}>{exam.name}</Typography>
                    <StatusPill tone={active ? "ok" : "neutral"}>
                        {t(active ? "home.examActive" : finished ? "home.examFinished" : "home.examInactive")}
                    </StatusPill>
                </div>
                <ExamDetails exam={exam} />
            </div>

            <div className={styles.actions}>
                <Button
                    // Проведённый экзамен запускают редко: кнопка не спорит с теми, что ждут запуска
                    variant={active ? "danger" : finished ? "secondary" : "primary"}
                    className={styles.toggle}
                    disabled={empty}
                    aria-describedby={empty ? reasonId : undefined}
                    onClick={() => {
                        setFailed(false);
                        if (active) setDialog("finish");
                        else setChecking(true);
                    }}
                >
                    {active ? <Square size={16} aria-hidden /> : <Play size={16} aria-hidden />}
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
                {exam.graded && (
                    <Link
                        href={`/exam/runs/${exam.graded.runId}`}
                        prefetch={false}
                        className={cn("btn btn-secondary", styles.live)}
                    >
                        <GraduationCap size={16} aria-hidden />
                        {t("home.grades.title")}
                    </Link>
                )}
                <ActionMenu
                    label={t("home.examActions")}
                    subject={exam.name}
                    disabled={pending}
                    items={[
                        { icon: Pencil, label: t("home.editExam"), href: `/exam/${exam.id}/edit` },
                        { icon: Copy, label: t("home.copyExam"), onSelect: () => setDialog("copy") },
                        { icon: Archive, label: t("home.archiveExam"), onSelect: () => setDialog("archive") },
                    ]}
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
            <CopyExam exam={exam} open={dialog === "copy"} onClose={() => setDialog(null)} />
            <ConfirmDialog
                open={dialog === "archive"}
                onClose={() => setDialog(null)}
                icon={Archive}
                label={t("home.archiveExam")}
                title={t("home.archiveExamTitle")}
                description={t(active ? "home.archiveExamActive" : "home.archiveExamDescription", { name: exam.name })}
                error={t("home.archiveExamError")}
                action={() => archiveExam(exam.id)}
            />
            <FinishExam exam={exam} open={dialog === "finish"} onClose={() => setDialog(null)} />
            {checking && (
                <StartCheck exam={exam} pending={pending} failed={failed} onClose={() => setChecking(false)} onStart={start} />
            )}
        </li>
    );
}
