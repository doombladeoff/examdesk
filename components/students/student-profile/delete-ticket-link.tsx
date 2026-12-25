"use client";

import { Button } from "@/components/ui/actions/button";
import { Typography } from "@/components/ui/typography";
import { useState, useTransition } from "react";
import { Link2Off } from "lucide-react";
import { deleteStudentTicketUrl } from "@/lib/actions/students";
import { Dialog, DialogActions } from "@/components/ui/overlay/dialog";
import { FormError } from "@/components/ui/forms/form-error";
import { useI18n } from "@/i18n/client";
import { ACTION_ERRORS } from "./action-errors";

export function DeleteTicketLink({ uid, email }: { uid: string; email: string }) {
    const { t } = useI18n();
    const [open, setOpen] = useState(false);
    const [error, setError] = useState("");
    const [pending, startTransition] = useTransition();

    return (
        <>
            <Button
                type="button"
                variant="secondary"
                onClick={() => {
                    setError("");
                    setOpen(true);
                }}
            >
                <Link2Off size={16} aria-hidden />
                {" "}
                {t("profile.deleteLink.button")}
            </Button>
            <Dialog open={open} onClose={() => setOpen(false)} pending={pending} title={t("profile.deleteLink.title")} tone="danger">
                <Typography type="body">{t("profile.deleteLink.text")}</Typography>
                <FormError>{error}</FormError>
                <DialogActions>
                    <Button
                        type="button"
                        variant="tertiary"
                        data-autofocus
                        disabled={pending}
                        onClick={() => setOpen(false)}
                    >
                        {t("common.cancel")}
                    </Button>
                    <Button
                        type="button"
                        variant="danger"
                        disabled={pending}
                        onClick={() => {
                            startTransition(async () => {
                                setError("");
                                try {
                                    const result = await deleteStudentTicketUrl({ uid, email });
                                    if (!result.ok) setError(t(ACTION_ERRORS[result.reason]));
                                    else setOpen(false);
                                }
                                catch { setError(t("profile.errors.badRequest")); }
                            });
                        }}
                    >
                        {pending && <span className="spinner" aria-hidden />}
                        {t("common.delete")}
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
}
