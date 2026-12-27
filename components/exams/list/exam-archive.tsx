"use client";

import { useState, useTransition } from "react";
import { Archive, ArchiveRestore, Trash2 } from "lucide-react";
import { ActionBar } from "@/components/ui/actions/action-bar";
import { Button } from "@/components/ui/actions/button";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { Checkbox } from "@/components/ui/forms/checkbox";
import { FormError } from "@/components/ui/forms/form-error";
import { LocalTime } from "@/components/ui/data/local-time";
import { StatusPill } from "@/components/ui/feedback/status-pill";
import { Typography } from "@/components/ui/typography";
import { useI18n } from "@/i18n/client";
import { deleteExams, restoreExams } from "@/lib/actions/exams";
import type { Exam } from "@/lib/exams/exams";
import { ConfirmAction } from "@/components/ui/overlay/confirm-action";
import styles from "./exam-archive.module.css";

export type ArchivedExam = Pick<Exam, "id" | "name" | "deleting" | "archivedAt"> & { students: number };

/** Столько названий помещается в окно удаления, об остальных говорит число. */
const MAX_NAMES = 5;

/** Архив: экзамены можно вернуть или удалить по одному и сразу несколько. */
export function ExamArchive({ exams }: { exams: ArchivedExam[] }) {
    const { t } = useI18n();
    const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
    const [failed, setFailed] = useState(false);
    const [pending, startTransition] = useTransition();
    // Возвращённые и удалённые экзамены сами выпадают из выбора
    const chosen = exams.filter(exam => selected.has(exam.id));
    const restorable = chosen.filter(exam => !exam.deleting);

    const select = (ids: string[], checked: boolean) => {
        setFailed(false);
        setSelected((prev) => {
            const next = new Set(prev);
            for (const id of ids) {
                if (checked) next.add(id);
                else next.delete(id);
            }
            return next;
        });
    };
    const all = exams.map(exam => exam.id);
    const restore = () => startTransition(async () => {
        setFailed(false);
        const ids = restorable.map(exam => exam.id);
        try {
            await restoreExams(ids);
            select(ids, false);
        }
        catch { setFailed(true); }
    });
    const names = chosen.slice(0, MAX_NAMES).map(exam => `«${exam.name}»`).join(", ")
        + (chosen.length > MAX_NAMES ? ` ${t("home.archiveSelect.more", { n: chosen.length - MAX_NAMES })}` : "");

    if (!exams.length) {
        return (
            <div className="card">
                <EmptyState icon={Archive} title={t("home.archiveEmpty")}>{t("home.archiveEmptyHint")}</EmptyState>
            </div>
        );
    }
    return (
        <>
            <section className={styles.panel} aria-label={t("home.archive")}>
                <div className={styles.selectAll}>
                    <Checkbox
                        checked={chosen.length === exams.length}
                        indeterminate={chosen.length > 0 && chosen.length < exams.length}
                        disabled={pending}
                        onChange={checked => select(all, checked)}
                        label={t("home.archiveSelect.all", { n: exams.length })}
                        showLabel
                    />
                </div>
                <ul className={styles.list}>
                    {exams.map(exam => (
                        <ArchiveRow
                            key={exam.id}
                            exam={exam}
                            selected={selected.has(exam.id)}
                            disabled={pending}
                            onToggle={checked => select([exam.id], checked)}
                        />
                    ))}
                </ul>
            </section>
            {chosen.length > 0 && (
                <>
                    {/* Место под плавающую панель: она не закрывает последние строки */}
                    <div className={styles.barSpace} />
                    <ActionBar
                        label={t("home.archiveSelect.barLabel")}
                        info={failed
                            ? <FormError>{t("home.archiveSelect.restoreError")}</FormError>
                            : t("home.archiveSelect.selected", { n: chosen.length })}
                    >
                        <Button variant="tertiary" disabled={pending} onClick={() => select(all, false)}>{t("home.archiveSelect.clear")}</Button>
                        <Button variant="secondary" isPending={pending} disabled={!restorable.length} onClick={restore}>
                            {!pending && <ArchiveRestore size={16} aria-hidden />}
                            {t("home.archiveSelect.restore")}
                        </Button>
                        <ConfirmAction
                            icon={Trash2}
                            danger
                            showLabel
                            disabled={pending}
                            label={t("home.archiveSelect.delete")}
                            title={t("home.archiveSelect.deleteTitle", { n: chosen.length })}
                            description={t("home.archiveSelect.deleteText", { names })}
                            error={t("home.archiveSelect.deleteError")}
                            action={() => deleteExams(chosen.map(exam => exam.id))}
                        />
                    </ActionBar>
                </>
            )}
        </>
    );
}

function ArchiveRow({ exam, selected, disabled, onToggle }: {
    exam: ArchivedExam;
    selected: boolean;
    disabled: boolean;
    onToggle: (checked: boolean) => void;
}) {
    const { t } = useI18n();
    const [failed, setFailed] = useState(false);
    const [pending, startTransition] = useTransition();

    const restore = () => startTransition(async () => {
        setFailed(false);
        try {
            await restoreExams([exam.id]);
        }
        catch { setFailed(true); }
    });

    return (
        <li className={styles.row} data-selected={selected || undefined}>
            <Checkbox checked={selected} disabled={disabled} onChange={onToggle} label={t("home.archiveSelect.one", { name: exam.name })} />
            <div className={styles.text}>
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
                    <Button variant="secondary" className={styles.restore} isPending={pending} disabled={disabled} onClick={restore}>
                        {!pending && <ArchiveRestore size={16} aria-hidden />}
                        {t("home.restoreExam")}
                    </Button>
                )}
                <ConfirmAction
                    icon={Trash2}
                    danger
                    className={styles.delete}
                    disabled={pending || disabled}
                    label={t("home.deleteExam")}
                    subject={exam.name}
                    title={t("home.deleteExamTitle")}
                    description={t("home.deleteExamDescription", { name: exam.name })}
                    error={t("home.deleteExamError")}
                    action={() => deleteExams([exam.id])}
                />
            </div>
            <div className={styles.error}><FormError>{failed && t("home.restoreExamError")}</FormError></div>
        </li>
    );
}
