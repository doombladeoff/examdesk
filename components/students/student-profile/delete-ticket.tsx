"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteStudentTicket } from "@/app/(pages)/admin/students/[id]/actions";
import { Dialog, DialogActions } from "@/components/ui/dialog";
import { FormError } from "@/components/ui/form-error";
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
        setError(ACTION_ERRORS[result.reason]);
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
        Удалить билет
      </button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        pending={pending}
        title="Удалить билет?"
      >
        <p className={styles.text}>
          У студента будет снят билет {ticketLabel} и удалена ссылка на него.
          Имя и группа сохранятся. Это действие нельзя отменить, но билет можно
          назначить заново, загрузив таблицу ответов.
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
            Отмена
          </button>
          <button
            type="button"
            className={cn("btn", styles.confirm)}
            onClick={confirm}
            disabled={pending}
            aria-busy={pending}
          >
            {pending && <span className="spinner" aria-hidden />}
            Удалить
          </button>
        </DialogActions>
      </Dialog>
    </>
  );
}
