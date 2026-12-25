"use client";

import { useId, useRef, useState } from "react";
import { Shuffle } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { Checkbox } from "@/components/ui/forms/checkbox";
import { Dialog, DialogActions } from "@/components/ui/overlay/dialog";
import { FormError } from "@/components/ui/forms/form-error";
import { Typography } from "@/components/ui/typography";
import { useI18n } from "@/i18n/client";
import { countTickets } from "@/lib/actions/exams";
import type { Answer } from "@/types/answer";
import { distributeTickets, findRepeatedTicket } from "@/utils/tickets/distribute-tickets";
import styles from "./exam-form.module.css";

type Props = {
    students: Answer[];
    ticketUrl: string;
    disabled: boolean;
    onDistribute: (students: Answer[], assigned: number) => void;
};

/** Кнопка и окно случайной раздачи. Меняет только список в форме: сохраняет его сама форма. */
export function RandomTickets({ students, ticketUrl, disabled, onDistribute }: Props) {
    const { t } = useI18n();
    const id = useId();
    const [open, setOpen] = useState(false);
    const [count, setCount] = useState("");
    const [counting, setCounting] = useState(false);
    /** Страниц в PDF или null, если посчитать не удалось. */
    const [pages, setPages] = useState<number | null>(null);
    const [replace, setReplace] = useState(false);
    const [error, setError] = useState("");
    const request = useRef(0);

    const assigned = students.filter(s => s.ticketNumber !== null).length;
    const repeated = assigned > 0 && !replace ? findRepeatedTicket(students) : null;
    const groupName = (group: string) => group || t("home.noGroup");

    async function show() {
        const current = ++request.current;
        setError("");
        setCount("");
        setPages(null);
        // Все билеты уже розданы: открыть окно имеет смысл только ради новой раздачи
        setReplace(assigned === students.length);
        setOpen(true);
        setCounting(true);
        const found = await countTickets(ticketUrl).catch(() => null);
        if (current !== request.current) return;
        setCounting(false);
        setPages(found);
        // Пока считали, число могли ввести вручную
        if (found) setCount(value => value || String(found));
    }

    function apply() {
        const tickets = Number(count);
        if (!Number.isSafeInteger(tickets) || tickets < 1 || tickets > 10_000) {
            setError(t("home.randomErrorCount"));
            return;
        }
        if (pages && tickets > pages) {
            setError(t("home.randomErrorPages", { n: pages }));
            return;
        }
        const result = distributeTickets(students, tickets, { keep: !replace });
        if (!result.ok) {
            setError(t("home.randomErrorGroup", {
                group: groupName(result.group),
                students: result.students,
                tickets: result.tickets,
            }));
            return;
        }
        onDistribute(result.students, result.assigned);
        setOpen(false);
    }

    return (
        <>
            <Button variant="secondary" disabled={disabled || students.length === 0} onClick={show}>
                <Shuffle size={16} aria-hidden />
                {t("home.randomTickets")}
            </Button>
            <Dialog
                open={open}
                onClose={() => setOpen(false)}
                title={t("home.randomTitle")}
                description={t("home.randomDescription")}
            >
                <div className={styles.fieldGroup}>
                    <label className="field" htmlFor={`${id}-count`}>{t("home.randomCount")}</label>
                    <input
                        id={`${id}-count`}
                        className="input"
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={pages ?? undefined}
                        data-autofocus
                        value={count}
                        aria-invalid={error ? true : undefined}
                        aria-describedby={`${id}-hint ${id}-error`}
                        onChange={(e) => {
                            setCount(e.target.value);
                            setError("");
                        }}
                        onKeyDown={(e) => {
                            // Окно стоит внутри формы экзамена: Enter не должен её отправлять
                            if (e.key !== "Enter") return;
                            e.preventDefault();
                            apply();
                        }}
                    />
                    <Typography type="body-sm" color="muted" id={`${id}-hint`} role="status">
                        {counting
                            ? t("home.randomCounting")
                            : pages
                                ? t("home.randomPages", { n: pages })
                                : t("home.randomNoPages")}
                    </Typography>
                </div>
                {assigned > 0 && (
                    <Checkbox
                        checked={replace}
                        onChange={(value) => {
                            setReplace(value);
                            setError("");
                        }}
                        label={t("home.randomReplace", { n: assigned })}
                        showLabel
                    />
                )}
                {repeated && (
                    <Typography type="body-sm" className={styles.warning}>
                        {t("home.randomRepeated", { group: groupName(repeated.group), n: repeated.ticketNumber })}
                    </Typography>
                )}
                <div id={`${id}-error`}><FormError>{error}</FormError></div>
                <DialogActions>
                    <Button variant="tertiary" onClick={() => setOpen(false)}>{t("common.cancel")}</Button>
                    <Button variant="primary" onClick={apply}>
                        <Shuffle size={16} aria-hidden />
                        {t("home.randomApply")}
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
}
