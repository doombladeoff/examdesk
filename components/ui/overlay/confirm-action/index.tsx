"use client";

import { useState, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { ConfirmDialog } from "@/components/ui/overlay/confirm-dialog";

type Props = {
    icon: LucideIcon;
    /** Название действия: подсказка у значка и кнопка в окне. */
    label: string;
    /** К чему относится действие: добавляется к подписи для скринридера. */
    subject?: string;
    /** Обычная кнопка с подписью вместо значка. */
    showLabel?: boolean;
    title: string;
    description: ReactNode;
    error: string;
    danger?: boolean;
    /** Ничего не удаляется, но последствия заметные: в окне знак внимания и красная кнопка. */
    warning?: boolean;
    /** Опасное действие, но кнопка на странице нейтральная: красной она станет в окне. */
    quiet?: boolean;
    disabled?: boolean;
    className?: string;
    action: () => Promise<void>;
};

/** Кнопка-значок, которая сначала спрашивает подтверждение в окне. */
export function ConfirmAction({ icon: Icon, label, subject, title, description, error, danger = false, warning = false, quiet = false, showLabel = false, disabled, className, action }: Props) {
    const [open, setOpen] = useState(false);

    return (
        <>
            <Button
                variant={showLabel ? (danger && !quiet ? "danger" : "secondary") : "ghost"}
                isIconOnly={!showLabel}
                className={className}
                disabled={disabled}
                aria-label={showLabel ? undefined : `${label}: ${subject}`}
                title={showLabel ? undefined : label}
                onClick={() => setOpen(true)}
            >
                <Icon size={showLabel ? 16 : 18} aria-hidden />
                {showLabel && label}
            </Button>
            <ConfirmDialog
                open={open}
                onClose={() => setOpen(false)}
                icon={Icon}
                label={label}
                title={title}
                description={description}
                error={error}
                danger={danger}
                warning={warning}
                action={action}
            />
        </>
    );
}
