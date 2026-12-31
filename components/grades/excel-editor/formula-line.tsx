"use client";

import { useState } from "react";
import type { XlsxCellAddress, XlsxViewerController } from "@extend-ai/react-xlsx";
import { useI18n } from "@/i18n/client";
import { cn } from "@/utils/styles/cn";
import styles from "./excel-editor.module.css";

/** Адрес и содержимое выбранной ячейки. Enter сохраняет, Escape отменяет. */
export function FormulaLine({ controller }: { controller: XlsxViewerController }) {
    const { t } = useI18n();
    const { activeCell, selectedRangeAddress, selectedFormula, selectedValue } = controller;
    /** cell: ячейка, с которой начали ввод, даже если потом нажали на другую. */
    const [draft, setDraft] = useState<{ cell: XlsxCellAddress; text: string } | null>(null);
    const formula = selectedFormula && `=${selectedFormula.replace(/^=/, "")}`;
    const shown = formula || selectedValue;

    const commit = () => {
        if (!draft) return;
        setDraft(null);
        const text = draft.text.trim();
        if (text.startsWith("=")) controller.setCellFormula(draft.cell, text);
        else controller.setCellValue(draft.cell, draft.text);
    };

    return (
        <div className={styles.line}>
            <span className={styles.address}>{selectedRangeAddress}</span>
            <input
                className={cn("input", styles.formula)}
                aria-label={t("home.table.formula.label")}
                placeholder={t("home.table.editor.tools.formula")}
                disabled={!activeCell || controller.readOnly}
                value={draft ? draft.text : shown}
                onChange={event => activeCell && setDraft({ cell: draft?.cell ?? activeCell, text: event.target.value })}
                onBlur={commit}
                onKeyDown={(event) => {
                    if (event.key === "Enter") commit();
                    if (event.key === "Escape") setDraft(null);
                }}
            />
        </div>
    );
}
