"use client";

import { Button } from "@/components/ui/actions/button";
import { useState, useTransition } from "react";
import { Link2 } from "lucide-react";
import { setStudentTicketUrl } from "@/lib/actions/students";
import { Dialog, DialogActions } from "@/components/ui/overlay/dialog";
import { FormError } from "@/components/ui/forms/form-error";
import { useI18n } from "@/i18n/client";
import { cn } from "@/utils/styles/cn";
import { isValidUrl } from "@/utils/url/url";
import { ACTION_ERRORS } from "./action-errors";
import styles from "./add-ticket-link.module.css";

type Props = {
    uid: string;
    email: string;
    /** Подпись кнопки, которая открывает окно. */
    label?: string;
    /** Класс для кнопки-триггера. */
    className?: string;
};

export function AddTicketLink({
    uid,
    email,
    label,
    className,
}: Props) {
    const { t } = useI18n();
    const [open, setOpen] = useState(false);
    const [url, setUrl] = useState("");
    const [error, setError] = useState("");
    const [pending, startTransition] = useTransition();

    const show = () => {
        setError("");
        setOpen(true);
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        const value = url.trim();

        if (!isValidUrl(value)) {
            setError(t("profile.addLink.invalid"));
            return;
        }
        setError("");

        startTransition(async () => {
            const result = await setStudentTicketUrl({ uid, email, url: value });
            if (!result.ok) {
                setError(t(ACTION_ERRORS[result.reason]));
                return;
            }
            setUrl("");
            setOpen(false);
        });
    };

    return (
        <>
            <Button
                type="button"
                variant="secondary"
                className={className}
                onClick={show}
            >
                <Link2 size={16} aria-hidden />
                {label ?? t("profile.ticket.addLink")}
            </Button>

            <Dialog
                open={open}
                onClose={() => setOpen(false)}
                pending={pending}
                title={t("profile.addLink.title")}
                description={t("profile.addLink.description")}
            >
                <form className={styles.form} onSubmit={submit} noValidate>
                    <div className={styles.fields}>
                        <label className="field">
                            UID
                            <input
                                className={cn("input", styles.readonly, styles.mono)}
                                value={uid}
                                readOnly
                            />
                        </label>

                        <label className="field">
                            Email
                            <input
                                className={cn("input", styles.readonly)}
                                value={email}
                                readOnly
                            />
                        </label>

                        <label className="field">
                            {t("profile.addLink.field")}
                            <input
                                data-autofocus
                                className="input"
                                type="url"
                                inputMode="url"
                                placeholder="https://..."
                                value={url}
                                onChange={e => setUrl(e.target.value)}
                                aria-invalid={!!error}
                                disabled={pending}
                                required
                            />
                        </label>
                    </div>

                    <FormError>{error}</FormError>

                    <DialogActions>
                        <Button
                            type="button"
                            variant="tertiary"
                            onClick={() => setOpen(false)}
                            disabled={pending}
                        >
                            {t("common.cancel")}
                        </Button>
                        <Button
                            type="submit"
                            variant="primary"
                            disabled={pending}
                            aria-busy={pending}
                        >
                            {pending && <span className="spinner" aria-hidden />}
                            {t("common.save")}
                        </Button>
                    </DialogActions>
                </form>
            </Dialog>
        </>
    );
}
