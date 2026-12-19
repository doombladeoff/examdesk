"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";
import { Dialog, DialogActions } from "@/components/ui/dialog";
import styles from "./header.module.css";

type Props = {
  signOutAction: () => Promise<void>;
};

export function AccountClient({ signOutAction }: Props) {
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
          aria-label="Выйти"
          title="Выйти"
          onClick={() => setOpen(true)}
        >
          <LogOut size={20} aria-hidden />
        </button>
      </div>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Выход из аккаунта"
        description="Вы действительно хотите выйти из своего аккаунта?"
        pending={pending}
      >
        <DialogActions>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setOpen(false)}
            disabled={pending}
          >
            Отмена
          </button>

          <button
            type="submit"
            className="btn btn-danger-fill"
            onClick={handleSignOut}
            disabled={pending}
          >
            {pending ? "Выходим..." : "Выйти"}
          </button>
        </DialogActions>
      </Dialog>
    </>
  );
}
