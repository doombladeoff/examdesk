"use client";

import { useState, useTransition } from "react";
import { Link2Off } from "lucide-react";
import { deleteStudentTicketUrl } from "@/app/(pages)/admin/students/[id]/actions";
import { Dialog, DialogActions } from "@/components/ui/dialog";
import { FormError } from "@/components/ui/form-error";
import { useI18n } from "@/i18n/client";
import { ACTION_ERRORS } from "./action-errors";

export function DeleteTicketLink({ uid, email }: { uid: string; email: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <>
      <button type="button" className="btn btn-secondary" onClick={() => { setError(""); setOpen(true); }}>
        <Link2Off size={16} aria-hidden /> {t("profile.deleteLink.button")}
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} pending={pending} title={t("profile.deleteLink.title")}>
        <p>{t("profile.deleteLink.text")}</p>
        <FormError>{error}</FormError>
        <DialogActions>
          <button type="button" className="btn btn-secondary" data-autofocus disabled={pending}
            onClick={() => setOpen(false)}>{t("common.cancel")}</button>
          <button type="button" className="btn btn-danger-fill" disabled={pending} onClick={() => {
            startTransition(async () => {
              setError("");
              try {
                const result = await deleteStudentTicketUrl({ uid, email });
                if (!result.ok) setError(t(ACTION_ERRORS[result.reason]));
                else setOpen(false);
              } catch { setError(t("profile.errors.badRequest")); }
            });
          }}>{pending && <span className="spinner" aria-hidden />}{t("common.delete")}</button>
        </DialogActions>
      </Dialog>
    </>
  );
}
