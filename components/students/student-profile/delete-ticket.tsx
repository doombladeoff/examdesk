"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteStudentTicket } from "@/app/(pages)/admin/students/[id]/actions";
import { Dialog, DialogActions } from "@/components/ui/dialog";
import { FormError } from "@/components/ui/form-error";
import { useI18n } from "@/i18n/client";
import { cn } from "@/utils/cn";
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
      <button
        type="button"
        className={cn("btn btn-danger", className)}
        onClick={show}
      >
        <Trash2 size={16} aria-hidden />
        {t("profile.deleteTicket.button")}
      </button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        pending={pending}
        title={t("profile.deleteTicket.title")}
      >
        <p className={styles.text}>
          {t("profile.deleteTicket.text", { ticket: ticketLabel })}
        </p>

        <FormError>{error}</FormError>

        <DialogActions>
          <button
            type="button"
            className="btn btn-secondary"
            data-autofocus
            onClick={() => setOpen(false)}
            disabled={pending}
          >
            {t("common.cancel")}
          </button>
          <button
            type="button"
            className={cn("btn", styles.confirm)}
            onClick={confirm}
            disabled={pending}
            aria-busy={pending}
          >
            {pending && <span className="spinner" aria-hidden />}
            {t("common.delete")}
          </button>
        </DialogActions>
      </Dialog>
    </>
  );
}
