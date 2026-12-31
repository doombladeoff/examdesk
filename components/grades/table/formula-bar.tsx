"use client";

import { ArrowDownToLine } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { useI18n } from "@/i18n/client";
import { cn } from "@/utils/styles/cn";
import { MAX_TABLE_TEXT } from "@/utils/grades/grade-table";
import type { useCellEditor } from "./use-cell-editor";
import styles from "./formula-bar.module.css";

type Props = {
    /** Название выбранной ячейки, например A1. */
    name: string;
    field: ReturnType<typeof useCellEditor>["bar"];
    /** null: в выбранной ячейке нет формулы. */
    onFill: (() => void) | null;
};

/** Строка над таблицей: содержимое выбранной ячейки целиком. Длинная формула в саму ячейку не помещается. */
export function FormulaBar({ name, field, onFill }: Props) {
    const { t } = useI18n();
    return (
        <div className={styles.bar}>
            <span className={styles.name} aria-hidden>{name}</span>
            <input
                {...field}
                className={cn("input", styles.field)}
                type="text"
                autoComplete="off"
                spellCheck={false}
                maxLength={MAX_TABLE_TEXT}
                aria-label={[t("home.table.formula.label"), name].filter(Boolean).join(" ")}
                placeholder={field.disabled ? t("home.table.formula.hint") : undefined}
            />
            <Button variant="secondary" className={styles.fill} disabled={!onFill} title={t("home.table.formula.fillHint")} onClick={onFill ?? undefined}>
                <ArrowDownToLine size={16} aria-hidden />
                {t("home.table.formula.fill")}
            </Button>
        </div>
    );
}
