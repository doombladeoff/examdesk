"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Pencil, Play, Square, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";
import { useI18n } from "@/i18n/client";
import { deleteExam, setExamStatus } from "@/app/exam-management-actions";
import { Dialog, DialogActions } from "@/components/ui/dialog";
import type { Exam } from "@/lib/exams";
import styles from "./exams.module.css";

function ExamRow({ exam }: { exam: Exam }) {
    const { t } = useI18n();
    const router = useRouter();
    const [active, setActive] = useState(exam.active);
    const [error, setError] = useState(false);
    const [pending, startTransition] = useTransition();
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [deleteError, setDeleteError] = useState(false);
    return (
        <article className={styles.row}>
            <div>
                <Typography type="h4" as="h2">{exam.name}</Typography>
                <Typography type="body-sm" color="muted">{t(exam.deleting ? "home.examDeleting" : active ? "home.examActive" : "home.examInactive")}</Typography>
            </div>
            <div className={styles.details}>
                {!exam.deleting && (
                    <Link href={`/exam/${exam.id}/edit`} className="btn btn-tertiary">
                        <Pencil size={16} aria-hidden />
                        {t("home.editExam")}
                    </Link>
                )}
                {!exam.deleting && (
                    <Button
                        variant={active ? "danger" : "primary"}
                        disabled={pending}
                        onClick={() => startTransition(async () => {
                            setError(false);
                            try {
                                await setExamStatus(exam.id, !active);
                                setActive(!active);
                            }
                            catch { setError(true); }
                        })}
                    >
                        {active ? <Square size={16} /> : <Play size={16} />}
                        {t(active ? "home.finishExam" : "home.startExam")}
                    </Button>
                )}
                <Button
                    variant="danger-soft"
                    isIconOnly
                    disabled={pending}
                    aria-label={t("home.deleteExam")}
                    title={t("home.deleteExam")}
                    onClick={() => {
                        setDeleteError(false);
                        setConfirmOpen(true);
                    }}
                >
                    <Trash2 size={16} aria-hidden />
                </Button>
            </div>
            {error && <span className="form-error" role="alert">{t("home.examError")}</span>}
            <Dialog
                open={confirmOpen}
                onClose={() => setConfirmOpen(false)}
                pending={pending}
                tone="danger"
                title={t("home.deleteExamTitle")}
                description={t("home.deleteExamDescription", { name: exam.name })}
            >
                {deleteError && <span className="form-error" role="alert">{t("home.deleteExamError")}</span>}
                <DialogActions>
                    <Button variant="tertiary" disabled={pending} data-autofocus onClick={() => setConfirmOpen(false)}>
                        {t("common.cancel")}
                    </Button>
                    <Button
                        variant="danger"
                        disabled={pending}
                        isPending={pending}
                        onClick={() => startTransition(async () => {
                            setDeleteError(false);
                            try {
                                await deleteExam(exam.id);
                                setConfirmOpen(false);
                            }
                            catch {
                                setDeleteError(true);
                                router.refresh();
                            }
                        })}
                    >
                        {!pending && <Trash2 size={16} aria-hidden />}
                        {t("home.deleteExam")}
                    </Button>
                </DialogActions>
            </Dialog>
        </article>
    );
}

export function ExamList({ exams }: { exams: Exam[] }) {
    const { t } = useI18n();
    return (
        <div className={styles.list}>
            <div className={styles.header}>
                <Typography type="h1">{t("home.exams")}</Typography>
                <Link className="btn btn-primary" href="/exam/create">{t("home.createExam")}</Link>
            </div>
            {exams.length
                ? exams.map(exam => <ExamRow key={exam.id} exam={exam} />)
                : <Typography type="body" color="muted">{t("home.noExams")}</Typography>}
        </div>
    );
}
