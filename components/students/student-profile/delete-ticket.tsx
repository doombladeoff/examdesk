"use client";

import { Button } from "@/components/ui/actions/button";
import { Typography } from "@/components/ui/typography";
import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteStudentTicket } from "@/lib/actions/students";
import { Dialog, DialogActions } from "@/components/ui/overlay/dialog";
import { FormError } from "@/components/ui/forms/form-error";
import { useI18n } from "@/i18n/client";
import { ACTION_ERRORS } from "./action-errors";
import styles from "./delete-ticket.module.css";

type Props = {
    uid: string;
    email: string;
    /** Как назвать билет в тексте подтверждения, например «№ 3». */
    ticketLabel: string;
    className?: string;
};

export function DeleteTicket({ uid, email, ticketLabel, className }: Props) {
    const { t } = useI18n();
    const [open, setOpen] = useState(false);
    const [error, setError] = useState("");
    const [pending, startTransition] = useTransition();

    const show = () => {
        setError("");
        setOpen(true);
    };

    const confirm = () => {
        setError("");
        startTransition(async () => {
            const result = await deleteStudentTicket({ uid, email });
            if (!result.ok) {
                setError(t(ACTION_ERRORS[result.reason]));
                return;
            }
            setOpen(false);
        });
    };

    return (
        <>
            <Button
                type="button"
                variant="danger-soft"
                className={className}
                onClick={show}
            >
                <Trash2 size={16} aria-hidden />
                {t("profile.deleteTicket.button")}
            </Button>

            <Dialog
                open={open}
                onClose={() => setOpen(false)}
                pending={pending}
                title={t("profile.deleteTicket.title")}
                tone="danger"
            >
                <Typography type="body-sm" color="muted" className={styles.text}>
                    {t("profile.deleteTicket.text", { ticket: ticketLabel })}
                </Typography>

                <FormError>{error}</FormError>

                <DialogActions>
                    <Button
                        type="button"
                        variant="tertiary"
                        data-autofocus
                        onClick={() => setOpen(false)}
                        disabled={pending}
                    >
                        {t("common.cancel")}
                    </Button>
                    <Button
                        type="button"
                        variant="danger"
                        isPending={pending}
                        onClick={confirm}
                        disabled={pending}
                        aria-busy={pending}
                    >
                        {t("common.delete")}
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
}
