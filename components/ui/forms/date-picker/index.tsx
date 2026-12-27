"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { useI18n } from "@/i18n/client";
import { INTL_TAG } from "@/i18n/config";
import { monthGrid, shiftDays, shiftMonths, today } from "@/utils/date/calendar";
import { cn } from "@/utils/styles/cn";
import styles from "./date-picker.module.css";

type Props = {
    label: string;
    /** YYYY-MM-DD или пустая строка. */
    value: string;
    placeholder: string;
    disabled?: boolean;
    onChange: (value: string) => void;
};

const STEPS: Record<string, (day: string) => string> = {
    ArrowLeft: day => shiftDays(day, -1),
    ArrowRight: day => shiftDays(day, 1),
    ArrowUp: day => shiftDays(day, -7),
    ArrowDown: day => shiftDays(day, 7),
    PageUp: day => shiftMonths(day, -1),
    PageDown: day => shiftMonths(day, 1),
};

/** Выбор дня в календаре сайта вместо системного окна браузера. */
export function DatePicker({ label, value, placeholder, disabled, onChange }: Props) {
    const { t, locale } = useI18n();
    const id = useId();
    const root = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const [open, setOpen] = useState(false);
    /** День, на котором стоит фокус; его месяц и показан. */
    const [cursor, setCursor] = useState(value || "2000-01-01");
    const [now, setNow] = useState("");
    /** Стрелки по дням переносят фокус, кнопки месяца оставляют его на себе. */
    const moveFocus = useRef(false);

    useEffect(() => {
        if (!open) return;
        const onPointerDown = (event: PointerEvent) => {
            if (!root.current?.contains(event.target as Node)) setOpen(false);
        };
        document.addEventListener("pointerdown", onPointerDown);
        return () => document.removeEventListener("pointerdown", onPointerDown);
    }, [open]);

    useEffect(() => {
        if (!open || !moveFocus.current) return;
        moveFocus.current = false;
        root.current?.querySelector<HTMLElement>("[data-day][tabindex=\"0\"]")?.focus();
    }, [open, cursor]);

    const format = (day: string, options: Intl.DateTimeFormatOptions) =>
        new Intl.DateTimeFormat(INTL_TAG[locale], { ...options, timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));

    const show = () => {
        const current = today();
        setNow(current);
        setCursor(value || current);
        moveFocus.current = true;
        setOpen(true);
    };

    const close = () => {
        setOpen(false);
        trigger.current?.focus();
    };

    const pick = (day: string) => {
        close();
        if (day !== value) onChange(day);
    };

    const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape" && open) {
            event.preventDefault();
            close();
            return;
        }
        const step = STEPS[event.key];
        if (!open || !step || !(event.target as HTMLElement).hasAttribute("data-day")) return;
        event.preventDefault();
        moveFocus.current = true;
        setCursor(step(cursor));
    };

    const days = monthGrid(cursor);

    return (
        <div className={styles.field}>
            <label className="field" id={`${id}-label`} htmlFor={id}>{label}</label>
            <div
                ref={root}
                className={styles.root}
                onKeyDown={onKeyDown}
                onBlur={(event) => {
                    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
                }}
            >
                <Button
                    ref={trigger}
                    id={id}
                    type="button"
                    variant="ghost"
                    unstyled
                    className={cn("input", styles.trigger)}
                    aria-labelledby={`${id}-label ${id}-value`}
                    aria-haspopup="dialog"
                    aria-expanded={open}
                    disabled={disabled}
                    onClick={() => open ? setOpen(false) : show()}
                >
                    <span id={`${id}-value`} data-empty={!value || undefined}>{value ? format(value, { dateStyle: "long" }) : placeholder}</span>
                    <CalendarDays className={styles.icon} aria-hidden />
                </Button>
                <div className={styles.popup} data-open={open} role="dialog" aria-label={label}>
                    <div className={styles.head}>
                        <span className={styles.month} aria-live="polite">{format(cursor, { month: "long", year: "numeric" })}</span>
                        <Button type="button" variant="ghost" isIconOnly aria-label={t("common.previousMonth")} title={t("common.previousMonth")} onClick={() => setCursor(shiftMonths(cursor, -1))}>
                            <ChevronLeft size={18} aria-hidden />
                        </Button>
                        <Button type="button" variant="ghost" isIconOnly aria-label={t("common.nextMonth")} title={t("common.nextMonth")} onClick={() => setCursor(shiftMonths(cursor, 1))}>
                            <ChevronRight size={18} aria-hidden />
                        </Button>
                    </div>
                    <div className={styles.grid}>
                        {days.slice(0, 7).map(day => <span key={day} className={styles.weekday} aria-hidden>{format(day, { weekday: "short" })}</span>)}
                        {days.map(day => (
                            <Button
                                key={day}
                                type="button"
                                variant="ghost"
                                unstyled
                                className={styles.day}
                                data-day={day}
                                data-outside={day.slice(0, 7) !== cursor.slice(0, 7) || undefined}
                                data-today={day === now || undefined}
                                aria-pressed={day === value}
                                aria-current={day === now ? "date" : undefined}
                                aria-label={format(day, { dateStyle: "full" })}
                                tabIndex={day === cursor ? 0 : -1}
                                onClick={() => pick(day)}
                            >
                                {Number(day.slice(8))}
                            </Button>
                        ))}
                    </div>
                    <div className={styles.foot}>
                        <Button type="button" variant="ghost" onClick={() => pick(now)}>{t("common.today")}</Button>
                        <Button type="button" variant="ghost" disabled={!value} onClick={() => pick("")}>{t("common.clear")}</Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
