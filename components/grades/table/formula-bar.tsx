"use client";

import { ArrowDownToLine } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { useI18n } from "@/i18n/client";
import { cn } from "@/utils/styles/cn";
import { MAX_TABLE_TEXT } from "@/utils/grades/grade-table";
import type { FormulaPart } from "@/utils/grades/formula";
import { FormulaText } from "./formula-text";
import type { useCellEditor } from "./use-cell-editor";
import styles from "./formula-bar.module.css";

type Props = {
    /** Название выбранной ячейки, например A1. */
    name: string;
    field: ReturnType<typeof useCellEditor>["bar"];
    /** Содержимое поля по частям. null: там не формула. */
    parts: FormulaPart[] | null;
    /** null: в выбранной ячейке нет формулы. */
    onFill: (() => void) | null;
    /** Формула повторится только в выделенных ячейках. */
    onlyMarked: boolean;
};

/** Строка над таблицей: содержимое выбранной ячейки целиком. Длинная формула в саму ячейку не помещается. */
export function FormulaBar({ name, field, parts, onFill, onlyMarked }: Props) {
    const { t } = useI18n();
    return (
        <div className={styles.bar}>
            <span className={styles.name} aria-hidden>{name}</span>
            <div className={styles.input}>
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
                <FormulaText parts={parts} className={styles.text} />
            </div>
            <Button variant="secondary" className={styles.fill} disabled={!onFill} title={t(onlyMarked ? "home.table.formula.fillMarkedHint" : "home.table.formula.fillHint")} onClick={onFill ?? undefined}>
                <ArrowDownToLine size={16} aria-hidden />
                {/* Обе надписи занимают одно место: кнопка не меняет ширину */}
                <span className={styles.labels}>
                    <span data-hidden={onlyMarked || undefined}>{t("home.table.formula.fill")}</span>
                    <span data-hidden={!onlyMarked || undefined}>{t("home.table.formula.fillMarked")}</span>
                </span>
            </Button>
        </div>
    );
}
