"use client";

import { useId, useState, type KeyboardEvent } from "react";
import { Check, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { useUnsaved } from "@/components/ui/forms/use-unsaved";
import { useI18n } from "@/i18n/client";
import type { Grade } from "@/types/grade";
import { cn } from "@/utils/styles/cn";
import { MAX_GRADE, parseGrade } from "@/utils/grades/grades";
import type { GradeStatus } from "./use-grades";
import styles from "./grades.module.css";

type Props = {
    /** Имя студента для подписи поля. */
    name: string;
    grade: Grade | undefined;
    /** Что видно, пока оценки нет. */
    placeholder?: string;
    status: GradeStatus | undefined;
    /** Без почты оценку не к кому привязать. */
    disabled: boolean;
    onSave: (value: number | null) => Promise<boolean>;
    /** Не задано: переключателя рядом с оценкой нет. */
    onShow?: (published: boolean) => void;
};

/** Enter ведёт к следующему студенту: оценки вводят подряд. Уход из поля сохраняет оценку. */
function focusNext(event: KeyboardEvent<HTMLInputElement>) {
    const fields = [...event.currentTarget.closest("[data-grades]")!.querySelectorAll<HTMLInputElement>("input[data-grade]:not(:disabled)")];
    const next = fields[fields.indexOf(event.currentTarget) + 1];
    if (next) {
        next.focus();
        next.select();
    }
    else event.currentTarget.blur();
}

/** Оценка студента: поле сохраняется само, рядом переключатель, видит ли её студент. */
export function GradeField({ name, grade, placeholder = "—", status, disabled, onSave, onShow }: Props) {
    const { t } = useI18n();
    const id = useId();
    /** Введённый, но ещё не сохранённый текст. */
    const [draft, setDraft] = useState<string | null>(null);
    const [invalid, setInvalid] = useState(false);
    const value = grade?.value ?? null;
    const saving = status?.kind === "saving";
    const saved = status?.kind === "saved" && draft === null;
    const published = grade?.published === true;
    useUnsaved(draft !== null);

    async function commit() {
        if (draft === null || saving) return;
        const next = parseGrade(draft);
        if (next === undefined) {
            setInvalid(true);
            return;
        }
        if (next === value || await onSave(next)) setDraft(null);
    }

    const message = disabled
        ? t("home.grades.noEmail")
        : invalid
            ? t("home.grades.invalid", { max: MAX_GRADE })
            : status?.kind === "failed"
                ? t("home.grades.failed")
                : status?.kind === "conflict"
                    ? t(status.by ? "home.grades.conflictBy" : "home.grades.conflict", { name: status.by })
                    : "";
    const visibility = `${t(published ? "home.grades.hide" : "home.grades.show")}: ${name}`;

    return (
        <div className={styles.field} data-centered={!onShow || undefined}>
            <input
                className={cn("input", styles.input)}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                maxLength={3}
                data-grade
                placeholder={placeholder}
                aria-label={`${t("home.grades.label")}: ${name}`}
                aria-invalid={invalid || undefined}
                aria-describedby={message ? `${id}-message` : undefined}
                disabled={disabled}
                readOnly={saving}
                value={draft ?? value ?? ""}
                onChange={(event) => {
                    setDraft(event.target.value.replace(/\D/g, ""));
                    setInvalid(false);
                }}
                onBlur={commit}
                onKeyDown={(event) => {
                    if (event.key === "Enter") {
                        event.preventDefault();
                        // Неверное число не отпускает: иначе его легко не заметить
                        if (draft !== null && parseGrade(draft) === undefined) setInvalid(true);
                        else focusNext(event);
                    }
                    else if (event.key === "Escape") {
                        setDraft(null);
                        setInvalid(false);
                    }
                }}
            />
            {onShow && (
                <Button
                    variant="ghost"
                    isIconOnly
                    className={styles.visibility}
                    data-published={published || undefined}
                    data-covered={saving || saved || undefined}
                    aria-label={visibility}
                    title={t(published ? "home.grades.hide" : "home.grades.show")}
                    disabled={value === null || saving || draft !== null}
                    onClick={() => onShow(!published)}
                >
                    {published ? <Eye size={18} aria-hidden /> : <EyeOff size={18} aria-hidden />}
                </Button>
            )}
            <span className={styles.status} role="status">
                {saving && <span className="btn-spinner" aria-hidden />}
                {saved && <Check size={onShow ? 18 : 16} aria-label={t("home.grades.saved")} />}
            </span>
            {message && <span id={`${id}-message`} className={styles.message} data-muted={disabled || undefined} role={disabled ? undefined : "alert"}>{message}</span>}
        </div>
    );
}
