"use client";

import { Button } from "@/components/ui/actions/button";
import { Typography } from "@/components/ui/typography";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { Trash2, TriangleAlert, X } from "lucide-react";
import { useScrollLock } from "@/components/ui/overlay/scroll-lock";
import { useI18n } from "@/i18n/client";
import { cn } from "@/utils/styles/cn";
import styles from "./dialog.module.css";

type Props = {
    open: boolean;
    onClose: () => void;
    title: string;
    description?: ReactNode;
    tone?: "danger" | "warning";
    /** Широкое окно: для списков и таблиц. */
    wide?: boolean;
    /** Пока идёт запрос, окно нельзя закрыть (Escape, фон, крестик). */
    pending?: boolean;
    children: ReactNode;
};

/** Названия вроде «КБ-26-1» не рвутся на дефисе: после него стоит невидимый знак, запрещающий перенос. */
const keepHyphens = (text: string) => text.replaceAll("-", "-\u2060");

/**
 * Модальное окно на нативном <dialog>: фокус остаётся внутри,
 * Escape закрывает, фон под окном неактивен.
 * Элемент с атрибутом data-autofocus получает фокус при открытии.
 */
export function Dialog({
    open,
    onClose,
    title,
    description,
    tone,
    wide = false,
    pending = false,
    children,
}: Props) {
    const { t } = useI18n();
    const ref = useRef<HTMLDialogElement>(null);
    const titleId = useId();
    useScrollLock(open);

    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) return;

        if (open && !dialog.open) {
            dialog.showModal();
            dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
        }
        else if (!open && dialog.open) {
            dialog.close();
        }
    }, [open]);

    return (
        <dialog
            ref={ref}
            className={cn(styles.dialog, wide && styles.wide)}
            aria-labelledby={titleId}
            onCancel={e => pending && e.preventDefault()}
            onClose={onClose}
            onClick={(e) => {
                // Клик по затемнению
                if (e.target === e.currentTarget && !pending) onClose();
            }}
        >
            <div className={styles.sheet}>
                <div className={styles.header}>
                    <div className={styles.heading}>
                        {tone && (
                            <span className={cn(styles.indicator, tone === "danger" ? styles.danger : styles.warning)} aria-hidden>
                                {tone === "danger" ? <Trash2 size={20} /> : <TriangleAlert size={20} />}
                            </span>
                        )}
                        <div>
                            <Typography type="h4" as="h2" id={titleId} className={styles.title}>
                                {keepHyphens(title)}
                            </Typography>
                            {description && <Typography type="body-sm" color="muted" className={styles.description}>{description}</Typography>}
                        </div>
                    </div>
                    <Button
                        variant="ghost"
                        unstyled
                        type="button"
                        className={styles.close}
                        onClick={onClose}
                        disabled={pending}
                        aria-label={t("common.close")}
                    >
                        <X size={16} aria-hidden />
                    </Button>
                </div>

                {children}
            </div>
        </dialog>
    );
}

/** Ряд кнопок внизу окна. */
export function DialogActions({
    children,
    className,
}: {
    children: ReactNode;
    className?: string;
}) {
    return <div className={cn(styles.actions, className)}>{children}</div>;
}
