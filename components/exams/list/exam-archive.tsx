"use client";

import { useState, useTransition } from "react";
import { Archive, ArchiveRestore, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { FormError } from "@/components/ui/forms/form-error";
import { LocalTime } from "@/components/ui/data/local-time";
import { StatusPill } from "@/components/ui/feedback/status-pill";
import { Typography } from "@/components/ui/typography";
import { useI18n } from "@/i18n/client";
import { deleteExam, restoreExam } from "@/lib/actions/exams";
import type { Exam } from "@/lib/exams/exams";
import { ConfirmAction } from "@/components/ui/overlay/confirm-action";
import styles from "./exam-list.module.css";

export type ArchivedExam = Pick<Exam, "id" | "name" | "deleting" | "archivedAt"> & { students: number };

export function ExamArchive({ exams }: { exams: ArchivedExam[] }) {
    const { t } = useI18n();
    if (!exams.length) {
        return (
            <div className="card">
                <EmptyState icon={Archive} title={t("home.archiveEmpty")}>{t("home.archiveEmptyHint")}</EmptyState>
            </div>
        );
    }
    return <ul className={styles.list}>{exams.map(exam => <ArchiveRow key={exam.id} exam={exam} />)}</ul>;
}

function ArchiveRow({ exam }: { exam: ArchivedExam }) {
    const { t } = useI18n();
    const [failed, setFailed] = useState(false);
    const [pending, startTransition] = useTransition();

    const restore = () => startTransition(async () => {
        setFailed(false);
        try {
            await restoreExam(exam.id);
        }
        catch { setFailed(true); }
    });

    return (
        <li className={styles.row}>
            <div className={styles.archived}>
                <div className={styles.info}>
                    <Typography type="h5" as="h2" className={styles.name}>{exam.name}</Typography>
                    {/* Удаление прервалось: часть списка уже стёрта, вернуть экзамен нельзя */}
                    {exam.deleting && <StatusPill tone="danger">{t("home.examDeleting")}</StatusPill>}
                </div>
                <Typography type="body-sm" color="muted">
                    {t("home.studentsCount", { n: exam.students })}
                    {exam.archivedAt && (
                        <>
                            {" · "}
                            {t("home.archivedAt")}
                            {" "}
                            <LocalTime iso={exam.archivedAt} />
                        </>
                    )}
                </Typography>
            </div>
            <div className={styles.actions}>
                {!exam.deleting && (
                    <Button variant="secondary" className={styles.restore} isPending={pending} onClick={restore}>
                        {!pending && <ArchiveRestore size={16} aria-hidden />}
                        {t("home.restoreExam")}
                    </Button>
                )}
                <ConfirmAction
                    icon={Trash2}
                    danger
                    className={styles.delete}
                    disabled={pending}
                    label={t("home.deleteExam")}
                    subject={exam.name}
                    title={t("home.deleteExamTitle")}
                    description={t("home.deleteExamDescription", { name: exam.name })}
                    error={t("home.deleteExamError")}
                    action={() => deleteExam(exam.id)}
                />
            </div>
            <div className={styles.error}><FormError>{failed && t("home.restoreExamError")}</FormError></div>
        </li>
    );
}
