"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { Dialog, DialogActions } from "@/components/ui/overlay/dialog";
import { FormError } from "@/components/ui/forms/form-error";
import { useI18n } from "@/i18n/client";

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
    /** Опасное действие, но кнопка на странице нейтральная: красной она станет в окне. */
    quiet?: boolean;
    disabled?: boolean;
    className?: string;
    action: () => Promise<void>;
};

/** Кнопка-значок, которая сначала спрашивает подтверждение в окне. */
export function ConfirmAction({ icon: Icon, label, subject, title, description, error, danger = false, quiet = false, showLabel = false, disabled, className, action }: Props) {
    const { t } = useI18n();
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [failed, setFailed] = useState(false);
    const [pending, startTransition] = useTransition();

    const confirm = () => startTransition(async () => {
        setFailed(false);
        try {
            await action();
            setOpen(false);
        }
        catch {
            setFailed(true);
            router.refresh();
        }
    });

    return (
        <>
            <Button
                variant={showLabel ? (danger && !quiet ? "danger" : "secondary") : "ghost"}
                isIconOnly={!showLabel}
                className={className}
                disabled={disabled}
                aria-label={showLabel ? undefined : `${label}: ${subject}`}
                title={showLabel ? undefined : label}
                onClick={() => {
                    setFailed(false);
                    setOpen(true);
                }}
            >
                <Icon size={showLabel ? 16 : 18} aria-hidden />
                {showLabel && label}
            </Button>
            <Dialog
                open={open}
                onClose={() => setOpen(false)}
                pending={pending}
                tone={danger ? "danger" : undefined}
                title={title}
                description={description}
            >
                <FormError>{failed && error}</FormError>
                <DialogActions>
                    <Button variant="tertiary" disabled={pending} data-autofocus onClick={() => setOpen(false)}>
                        {t("common.cancel")}
                    </Button>
                    <Button variant={danger ? "danger" : "primary"} isPending={pending} onClick={confirm}>
                        {!pending && <Icon size={16} aria-hidden />}
                        {label}
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
}
