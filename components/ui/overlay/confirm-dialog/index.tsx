"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { Dialog, DialogActions } from "@/components/ui/overlay/dialog";
import { FormError } from "@/components/ui/forms/form-error";
import { useI18n } from "@/i18n/client";

type Props = {
    open: boolean;
    onClose: () => void;
    icon: LucideIcon;
    /** Название действия на кнопке подтверждения. */
    label: string;
    title: string;
    description: ReactNode;
    error: string;
    danger?: boolean;
    /** Красная кнопка, но знак внимания вместо корзины: ничего не удаляется. */
    warning?: boolean;
    action: () => Promise<void>;
};

/** Окно, которое спрашивает подтверждение и выполняет действие. */
export function ConfirmDialog({ open, onClose, icon: Icon, label, title, description, error, danger = false, warning = false, action }: Props) {
    const { t } = useI18n();
    const router = useRouter();
    const [failed, setFailed] = useState(false);
    const [pending, startTransition] = useTransition();

    const close = () => {
        setFailed(false);
        onClose();
    };
    const confirm = () => startTransition(async () => {
        setFailed(false);
        try {
            await action();
            onClose();
        }
        catch {
            setFailed(true);
            router.refresh();
        }
    });

    return (
        <Dialog open={open} onClose={close} pending={pending} tone={danger ? "danger" : warning ? "warning" : undefined} title={title} description={description}>
            <FormError>{failed && error}</FormError>
            <DialogActions>
                <Button variant="tertiary" disabled={pending} data-autofocus onClick={close}>
                    {t("common.cancel")}
                </Button>
                <Button variant={danger || warning ? "danger" : "primary"} isPending={pending} onClick={confirm}>
                    {!pending && <Icon size={16} aria-hidden />}
                    {label}
                </Button>
            </DialogActions>
        </Dialog>
    );
}
