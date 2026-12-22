"use client";

import { memo } from "react";
import { Check, Clock, TriangleAlert } from "lucide-react";
import { useI18n } from "@/i18n/client";
import type { TicketStatus } from "@/types/ticket";
import { getHostname } from "@/utils/url";
import { urlInputId } from "./limits";
import styles from "./TicketLinks.module.css";

export type TilePhase = "queued" | "sending";

type Props = {
    n: number;
    value: string;
    /** Ссылка введена, но это не адрес http(s) (и поле уже можно подсвечивать). */
    invalid: boolean;
    /** Ссылка введена и корректна. */
    valid: boolean;
    phase?: TilePhase;
    result?: TicketStatus;
    disabled: boolean;
    onChange: (n: number, value: string) => void;
    onBlur: (n: number) => void;
    /** Вставили несколько строк: раскладываем их по следующим билетам. */
    onPasteLines: (n: number, text: string) => void;
};

/**
 * Одна плитка: номер билета, поле ссылки и индикатор справа.
 * Скругления вложены по правилу R_внеш = R_внутр + padding (см. CSS): номер и индикатор
 * имеют радиус --r-inner и отстоят от края плитки на --pad и рамку.
 * memo: при вводе в одно поле остальные 199 плиток не перерисовываются.
 */
export const TicketTile = memo(function TicketTile({
    n,
    value,
    invalid,
    valid,
    phase,
    result,
    disabled,
    onChange,
    onBlur,
    onPasteLines,
}: Props) {
    const { t } = useI18n();

    return (
        <div
            className={styles.tile}
            data-invalid={invalid ? "" : undefined}
            data-result={result?.state}
        >
            <span className={styles.number} data-filled={valid ? "" : undefined}>
                {n}
            </span>

            <input
                id={urlInputId(n)}
                className={styles.url}
                type="url"
                inputMode="url"
                autoComplete="off"
                placeholder="https://..."
                aria-label={t("assign.tile.urlLabel", { n })}
                aria-invalid={invalid}
                title={valid ? (getHostname(value) ?? undefined) : undefined}
                value={value}
                disabled={disabled}
                onChange={e => onChange(n, e.target.value)}
                onBlur={() => onBlur(n)}
                onPaste={(e) => {
                    const text = e.clipboardData.getData("text");
                    if (/\r?\n/.test(text.trim())) {
                        e.preventDefault();
                        onPasteLines(n, text);
                    }
                }}
                onKeyDown={(e) => {
                    // Как в таблице: Enter переходит к следующему билету
                    if (e.key !== "Enter") return;
                    e.preventDefault();
                    document.getElementById(urlInputId(n + 1))?.focus();
                }}
            />

            <Indicator phase={phase} result={result} invalid={invalid} valid={valid} />
        </div>
    );
});

function Indicator({
    phase,
    result,
    invalid,
    valid,
}: Pick<Props, "phase" | "result" | "invalid" | "valid">) {
    const { t } = useI18n();

    if (phase === "sending") {
        return (
            <span
                className={styles.chip}
                title={t("assign.tile.sending")}
                role="status"
            >
                <span className="spinner" aria-hidden />
                <span className="sr-only">{t("assign.tile.sending")}</span>
            </span>
        );
    }

    if (phase === "queued") {
        return (
            <span className={styles.chip} title={t("assign.tile.queued")}>
                <Clock aria-hidden />
                <span className="sr-only">{t("assign.tile.queued")}</span>
            </span>
        );
    }

    if (result) {
        const { state, count, msg } = result;
        if (state === "ok") {
            return (
                <span className={`${styles.chip} fade-in`} data-tone="ok">
                    <Check aria-hidden />
                    {" "}
                    {t("assign.tile.updated", { n: count ?? 0 })}
                </span>
            );
        }
        if (state === "missing") {
            return (
                <span
                    className={`${styles.chip} fade-in`}
                    data-tone="warn"
                    title={t("assign.tile.noStudentsTitle")}
                >
                    {t("assign.tile.noStudents")}
                </span>
            );
        }
        return (
            <span
                className={`${styles.chip} fade-in`}
                data-tone="danger"
                title={msg ? t("assign.tile.errorCode", { code: msg }) : undefined}
            >
                <TriangleAlert aria-hidden />
                {" "}
                {t("assign.tile.error")}
            </span>
        );
    }

    if (invalid) {
        return (
            <span
                className={styles.chip}
                data-tone="danger"
                title={t("assign.tile.invalid")}
            >
                <TriangleAlert aria-hidden />
                <span className="sr-only">{t("assign.tile.invalid")}</span>
            </span>
        );
    }

    if (valid) {
        return (
            <span className={styles.chip} data-tone="ok">
                <Check aria-hidden />
                <span className="sr-only">{t("assign.tile.valid")}</span>
            </span>
        );
    }

    return null;
}
