"use client";

import { useState } from "react";
import { Eye } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { ConfirmDialog } from "@/components/ui/overlay/confirm-dialog";
import { useI18n } from "@/i18n/client";
import type { GradesSummary as Summary } from "@/utils/grades/grades";
import styles from "./grades.module.css";

type Props = { summary: Summary; total: number; saving: boolean; onShowAll: () => Promise<void> };

/** Сколько студентов оценено, средний балл и кнопка, которая показывает оценки студентам. */
export function GradesSummary({ summary: { graded, hidden, average }, total, saving, onShowAll }: Props) {
    const { t, locale } = useI18n();
    const [open, setOpen] = useState(false);

    return (
        <div className={styles.summary}>
            <span>{t("home.grades.graded", { n: graded, total })}</span>
            <span>
                {t("home.grades.average", {
                    n: average === null ? "—" : new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(average),
                })}
            </span>
            <Button variant="secondary" size="sm" className={styles.showAll} disabled={!hidden || saving} onClick={() => setOpen(true)}>
                <Eye size={16} aria-hidden />
                {hidden || !graded ? t("home.grades.showAll", { n: hidden }) : t("home.grades.allShown")}
            </Button>
            <ConfirmDialog
                open={open}
                onClose={() => setOpen(false)}
                icon={Eye}
                label={t("home.grades.showAllConfirm")}
                title={t("home.grades.showAllTitle")}
                description={t("home.grades.showAllText", { n: hidden })}
                error={t("home.grades.showAllError")}
                action={onShowAll}
            />
        </div>
    );
}
