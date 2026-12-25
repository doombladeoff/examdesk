"use client";

import { Button } from "@/components/ui/actions/button";
import { useState } from "react";
import { LogOut } from "lucide-react";
import { Dialog, DialogActions } from "@/components/ui/overlay/dialog";
import { useI18n } from "@/i18n/client";
import styles from "./header.module.css";

type Props = {
    signOutAction: () => Promise<void>;
    className?: string;
};

export function AccountClient({ signOutAction, className }: Props) {
    const { t } = useI18n();
    const [open, setOpen] = useState(false);
    const [pending, setPending] = useState(false);

    async function handleSignOut() {
        try {
            setPending(true);
            await signOutAction();
        }
        finally {
            setPending(false);
            setOpen(false);
        }
    }

    return (
        <>
            <div className={className ? undefined : styles.account}>
                <Button
                    variant="ghost"
                    unstyled
                    type="button"
                    className={className ?? styles.logout}
                    aria-label={t("shell.account.signOut")}
                    title={t("shell.account.signOut")}
                    onClick={() => setOpen(true)}
                >
                    <LogOut size={20} aria-hidden />
                    {className && <span>{t("shell.account.signOut")}</span>}
                </Button>
            </div>

            <Dialog
                open={open}
                onClose={() => setOpen(false)}
                title={t("shell.account.title")}
                tone="warning"
                description={t("shell.account.confirm")}
                pending={pending}
            >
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
                        variant="danger"
                        onClick={handleSignOut}
                        disabled={pending}
                    >
                        {pending
                            ? t("shell.account.signingOut")
                            : t("shell.account.signOut")}
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
}
