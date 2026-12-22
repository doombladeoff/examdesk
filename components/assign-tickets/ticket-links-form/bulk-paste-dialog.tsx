"use client";

import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";
import { useState } from "react";
import { Dialog, DialogActions } from "@/components/ui/dialog";
import { useI18n } from "@/i18n/client";
import { cn } from "@/utils/cn";
import { MAX_TICKETS } from "./limits";
import styles from "./TicketLinks.module.css";

type Props = {
    open: boolean;
    onClose: () => void;
    /** lines[i] относится к билету start + i; пустая строка пропускает билет. */
    onApply: (lines: string[], start: number) => void;
};

export function parseLines(text: string) {
    const lines = text.split(/\r?\n/).map(line => line.trim());
    while (lines.length && !lines[lines.length - 1]) lines.pop();
    return lines;
}

/** Вставка ссылок списком: по одной в строке, начиная с выбранного номера билета. */
export function BulkPasteDialog({ open, onClose, onApply }: Props) {
    const { t } = useI18n();
    const [text, setText] = useState("");
    const [startInput, setStartInput] = useState("1");

    const start = Math.min(Math.max(Number(startInput) || 1, 1), MAX_TICKETS);
    const lines = parseLines(text);
    const fitting = Math.min(lines.length, MAX_TICKETS - start + 1);
    const last = start + fitting - 1;

    const apply = () => {
        if (!lines.length) return;
        onApply(lines, start);
        setText("");
        setStartInput("1");
        onClose();
    };

    return (
        <Dialog
            open={open}
            onClose={onClose}
            title={t("assign.bulk.title")}
            description={t("assign.bulk.description")}
        >
            <div className={styles.pasteForm}>
                <label className={cn("field", styles.pasteStart)}>
                    {t("assign.bulk.startAt")}
                    <input
                        className="input"
                        type="text"
                        inputMode="numeric"
                        value={startInput}
                        onChange={e =>
                            setStartInput(e.target.value.replace(/\D/g, "").slice(0, 3))}
                        onBlur={() => setStartInput(String(start))}
                    />
                </label>

                <label className="field">
                    {t("assign.bulk.links")}
                    <textarea
                        className={cn("input", styles.textarea)}
                        rows={8}
                        wrap="off"
                        spellCheck={false}
                        data-autofocus
                        placeholder={"https://...\nhttps://...\nhttps://..."}
                        value={text}
                        onChange={e => setText(e.target.value)}
                    />
                </label>

                <Typography type="body" className={styles.pasteHint} aria-live="polite">
                    {lines.length === 0
                        ? t("assign.bulk.hintEmpty")
                        : fitting < lines.length
                            ? t("assign.bulk.hintOver", {
                                    from: start,
                                    to: last,
                                    max: MAX_TICKETS,
                                })
                            : fitting === 1
                                ? t("assign.bulk.hintOne", { n: start })
                                : t("assign.bulk.hintRange", { from: start, to: last })}
                </Typography>
            </div>

            <DialogActions>
                <Button type="button" variant="tertiary" onClick={onClose}>
                    {t("common.cancel")}
                </Button>
                <Button
                    type="button"
                    variant="primary"
                    onClick={apply}
                    disabled={lines.length === 0}
                >
                    {t("assign.bulk.apply")}
                </Button>
            </DialogActions>
        </Dialog>
    );
}
