"use client";

import { Button } from "@/components/ui/actions/button";
import { Typography } from "@/components/ui/typography";
import { useState } from "react";
import { Trash2, X } from "lucide-react";
import { ActionBar } from "@/components/ui/actions/action-bar";
import { Dialog, DialogActions } from "@/components/ui/overlay/dialog";
import { Progress } from "@/components/ui/feedback/progress";
import { useI18n } from "@/i18n/client";
import type { Run } from "./use-clear-ticket-links";
import styles from "./selection-bar.module.css";

type Props = {
    selected: number;
    /** Из выбранных: сколько на других страницах списка. */
    elsewhere: number;
    /** Из выбранных: у скольких есть ссылка (только их затронет удаление). */
    withLink: number;
    run: Run | null;
    onClear: () => void;
    onDismissResult: () => void;
    onConfirmDelete: () => void;
};

/**
 * Плавающая панель действий над выбранными студентами. Три состояния:
 * выбор (счётчик и кнопки), выполнение (прогресс) и итог (результат).
 */
export function SelectionBar({
    selected,
    elsewhere,
    withLink,
    run,
    onClear,
    onDismissResult,
    onConfirmDelete,
}: Props) {
    const { t, plural } = useI18n();
    const [confirmOpen, setConfirmOpen] = useState(false);
    const running = run?.phase === "running";

    return (
        <>
            <ActionBar
                label={t("students.bar.region")}
                info={
                    run
                        ? (
                                <>
                                    <span>
                                        {running ? t("students.bar.deleting") : t("students.bar.done")}
                                        <span className={styles.count}>
                                            {" "}
                                            {running
                                                ? t("students.bar.progress", {
                                                        done: run.done + run.failed,
                                                        total: run.total,
                                                    })
                                                : run.failed
                                                    ? t("students.bar.resultErrors", {
                                                            done: run.done,
                                                            failed: run.failed,
                                                        })
                                                    : t("students.bar.resultDone", { done: run.done })}
                                        </span>
                                    </span>
                                    {running && (
                                        <div className={styles.progress}>
                                            <Progress done={run.done + run.failed} total={run.total} />
                                        </div>
                                    )}
                                </>
                            )
                        : (
                                <span>
                                    {t("students.bar.selected")}
                                    {" "}
                                    <b>{selected}</b>
                                    {elsewhere > 0 && (
                                        <span className={styles.count}>
                                            {" · "}
                                            {t("students.bar.elsewhere", { n: elsewhere })}
                                        </span>
                                    )}
                                    {withLink < selected && (
                                        <span className={styles.count}>
                                            {" · "}
                                            {t("students.bar.withLink", { n: withLink })}
                                        </span>
                                    )}
                                </span>
                            )
                }
            >
                {run
                    ? (
                            !running && (
                                <Button
                                    type="button"
                                    variant="secondary"
                                    onClick={onDismissResult}
                                >
                                    <X size={16} aria-hidden />
                                    {t("common.close")}
                                </Button>
                            )
                        )
                    : (
                            <>
                                <Button type="button" variant="secondary" onClick={onClear}>
                                    {t("students.bar.clear")}
                                </Button>
                                <Button
                                    type="button"
                                    variant="danger"
                                    onClick={() => setConfirmOpen(true)}
                                    disabled={withLink === 0}
                                    title={
                                        withLink === 0 ? t("students.bar.noLinks") : undefined
                                    }
                                >
                                    <Trash2 size={16} aria-hidden />
                                    {t("students.bar.deleteLink")}
                                </Button>
                            </>
                        )}
            </ActionBar>

            <Dialog
                open={confirmOpen}
                onClose={() => setConfirmOpen(false)}
                title={t("students.bar.confirmTitle")}
                tone="danger"
            >
                <Typography type="body-sm" color="muted" className={styles.text}>
                    {plural("students.bar.confirmText", withLink)}
                    {" "}
                    {t("students.bar.confirmRest")}
                    {withLink < selected
                        && ` ${t("students.bar.confirmSkipped", { n: selected - withLink })}`}
                </Typography>

                <DialogActions>
                    <Button
                        type="button"
                        variant="tertiary"
                        data-autofocus
                        onClick={() => setConfirmOpen(false)}
                    >
                        {t("common.cancel")}
                    </Button>
                    <Button
                        type="button"
                        variant="danger"
                        onClick={() => {
                            setConfirmOpen(false);
                            onConfirmDelete();
                        }}
                    >
                        {t("common.delete")}
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
}
