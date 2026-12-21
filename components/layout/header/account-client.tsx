"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";
import { Dialog, DialogActions } from "@/components/ui/dialog";
import { useI18n } from "@/i18n/client";
import styles from "./header.module.css";

type Props = {
  signOutAction: () => Promise<void>;
};

export function AccountClient({ signOutAction }: Props) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleSignOut() {
    try {
      setPending(true);
      await signOutAction();
    } finally {
      setPending(false);
      setOpen(false);
    }
  }

  return (
    <>
      <div className={styles.account}>
        <button
          type="button"
          className={styles.logout}
          aria-label={t("shell.account.signOut")}
          title={t("shell.account.signOut")}
          onClick={() => setOpen(true)}
        >
          <LogOut size={20} aria-hidden />
        </button>
      </div>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={t("shell.account.title")}
        description={t("shell.account.confirm")}
        pending={pending}
      >
        <DialogActions>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setOpen(false)}
            disabled={pending}
          >
            {t("common.cancel")}
          </button>

          <button
            type="submit"
            className="btn btn-danger-fill"
            onClick={handleSignOut}
            disabled={pending}
          >
            {pending
              ? t("shell.account.signingOut")
              : t("shell.account.signOut")}
          </button>
        </DialogActions>
      </Dialog>
    </>
  );
}
