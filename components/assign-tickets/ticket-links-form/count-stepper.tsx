"use client";

import { Button } from "@/components/ui/button";
import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { useI18n } from "@/i18n/client";
import styles from "./TicketLinks.module.css";

type Props = {
    value: number;
    min: number;
    max: number;
    onChange: (value: number) => void;
    disabled?: boolean;
};

/** Число билетов: кнопки −/+ и ручной ввод. Значение применяется сразу, без отдельной кнопки. */
export function CountStepper({ value, min, max, onChange, disabled }: Props) {
    const { t } = useI18n();
    // Пока поле редактируют, показываем набранное: иначе нельзя стереть число и набрать новое
    const [draft, setDraft] = useState<string | null>(null);

    return (
        <div className={styles.stepper} role="group" aria-label={t("assign.stepper.label")}>
            <Button
                variant="ghost"
                unstyled
                type="button"
                className={styles.stepButton}
                onClick={() => onChange(Math.max(min, value - 1))}
                disabled={disabled || value <= min}
                aria-label={t("assign.stepper.decrease")}
            >
                <Minus size={16} aria-hidden />
            </Button>

            <input
                className={styles.stepInput}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                aria-label={t("assign.stepper.label")}
                value={draft ?? String(value)}
                disabled={disabled}
                onFocus={e => e.target.select()}
                onChange={(e) => {
                    const raw = e.target.value.replace(/\D/g, "").slice(0, 3);
                    setDraft(raw);
                    const n = Number(raw);
                    if (raw && n >= min && n <= max) onChange(n);
                }}
                onBlur={() => {
                    // Больше лимита: берём максимум. Пусто или 0: остаётся прежнее значение
                    const n = Number(draft);
                    if (draft && n > max) onChange(max);
                    setDraft(null);
                }}
            />

            <Button
                variant="ghost"
                unstyled
                type="button"
                className={styles.stepButton}
                onClick={() => onChange(Math.min(max, value + 1))}
                disabled={disabled || value >= max}
                aria-label={t("assign.stepper.increase")}
            >
                <Plus size={16} aria-hidden />
            </Button>
        </div>
    );
}
