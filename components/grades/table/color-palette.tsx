"use client";

import { useEffect } from "react";
import { Eraser } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { useI18n } from "@/i18n/client";
import type { PaletteColor } from "@/types/grade-table";
import { cn } from "@/utils/styles/cn";
import { CELL_COLORS } from "@/utils/grades/cell-colors";
import styles from "./cell-colors.module.css";

/** Чем сейчас красят: цвет или ластик. */
export type Brush = PaletteColor | "none";

type Props = {
    brush: Brush | null;
    /** Сумма и среднее выделенных ячеек. null: ничего не выделено. */
    summary: string | null;
    onChange: (brush: Brush | null) => void;
};

/** Палитра над таблицей. Повторное нажатие на цвет или Escape заканчивает раскраску. */
export function ColorPalette({ brush, summary, onChange }: Props) {
    const { t } = useI18n();

    useEffect(() => {
        if (!brush) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") onChange(null);
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [brush, onChange]);

    return (
        <div className={styles.palette}>
            <p className={styles.hint} aria-live="polite">{summary ?? t(brush ? "home.table.paint" : "home.table.pickColor")}</p>
            <div className={cn(styles.swatches, styles.colors)} role="group" aria-label={t("home.table.cellColor")}>
                {[...CELL_COLORS, "none" as const].map(color => (
                    <Button
                        key={color}
                        unstyled
                        className={styles.swatch}
                        data-color={color}
                        aria-pressed={brush === color}
                        aria-label={t(`home.table.colors.${color}`)}
                        title={t(`home.table.colors.${color}`)}
                        onClick={() => onChange(brush === color ? null : color)}
                    >
                        {color === "none" && <Eraser size={16} aria-hidden />}
                    </Button>
                ))}
            </div>
        </div>
    );
}
