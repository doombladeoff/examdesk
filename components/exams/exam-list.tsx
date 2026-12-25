"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { CircleAlert, ClipboardList, Pencil, Play, Plus, Square, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogActions } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { FormError } from "@/components/ui/form-error";
import { PageHeader } from "@/components/ui/page-header";
import { StatusPill } from "@/components/ui/status-pill";
import { Typography } from "@/components/ui/typography";
import { useI18n } from "@/i18n/client";
import { deleteExam, setExamStatus } from "@/lib/actions/exams";
import type { Exam } from "@/lib/exams";
import { CopyExam } from "./copy-exam";
import styles from "./exam-list.module.css";

export type ExamListItem = Pick<Exam, "id" | "name" | "active" | "deleting"> & {
    /** В экзамене нет студентов: запускать нечего. */
    empty: boolean;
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
            <PageHeader title={t("home.exams")} action={exams.length > 0 && create} />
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
    const [pending, startTransition] = useTransition();
    const { active, deleting, empty } = exam;

    // Новое состояние приходит с сервера: действие обновляет страницу
    const toggle = () => startTransition(async () => {
        setFailed(false);
        try {
            await setExamStatus(exam.id, !active);
        }
        catch {
            setFailed(true);
            // Список мог измениться в другой вкладке
            router.refresh();
        }
    });

    return (
        <li className={styles.row}>
            <div className={styles.info}>
                <Typography type="h5" as="h2" className={styles.name}>{exam.name}</Typography>
                <StatusPill tone={deleting ? "danger" : active ? "ok" : "neutral"}>
                    {t(deleting ? "home.examDeleting" : active ? "home.examActive" : "home.examInactive")}
                </StatusPill>
            </div>

            <div className={styles.actions}>
                {!deleting && (
                    <>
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
                    </>
                )}
                <DeleteExam exam={exam} disabled={pending} />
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

function DeleteExam({ exam, disabled }: { exam: ExamListItem; disabled: boolean }) {
    const { t } = useI18n();
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [failed, setFailed] = useState(false);
    const [pending, startTransition] = useTransition();

    const remove = () => startTransition(async () => {
        setFailed(false);
        try {
            await deleteExam(exam.id);
            setOpen(false);
        }
        catch {
            setFailed(true);
            router.refresh();
        }
    });

    return (
        <>
            <Button
                variant="ghost"
                isIconOnly
                className={styles.delete}
                disabled={disabled}
                aria-label={`${t("home.deleteExam")}: ${exam.name}`}
                title={t("home.deleteExam")}
                onClick={() => {
                    setFailed(false);
                    setOpen(true);
                }}
            >
                <Trash2 size={18} aria-hidden />
            </Button>
            <Dialog
                open={open}
                onClose={() => setOpen(false)}
                pending={pending}
                tone="danger"
                title={t("home.deleteExamTitle")}
                description={t("home.deleteExamDescription", { name: exam.name })}
            >
                <FormError>{failed && t("home.deleteExamError")}</FormError>
                <DialogActions>
                    <Button variant="tertiary" disabled={pending} data-autofocus onClick={() => setOpen(false)}>
                        {t("common.cancel")}
                    </Button>
                    <Button variant="danger" isPending={pending} onClick={remove}>
                        {!pending && <Trash2 size={16} aria-hidden />}
                        {t("home.deleteExam")}
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
}
