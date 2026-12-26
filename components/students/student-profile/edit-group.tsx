"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { FormError } from "@/components/ui/forms/form-error";
import { Dialog, DialogActions } from "@/components/ui/overlay/dialog";
import { useI18n } from "@/i18n/client";
import { setStudentGroup } from "@/lib/actions/students";
import { MAX_STUDENT_GROUP } from "@/utils/validation/exam-validation";
import { ACTION_ERRORS } from "./action-errors";
import styles from "./add-ticket-link.module.css";

type Props = {
    uid: string;
    email: string;
    group: string;
    /** Что подставить в поле, если группы в профиле ещё нет. */
    suggested: string;
};

/** Меняет группу в профиле. Списки экзаменов хранят свою копию и не меняются. */
export function EditGroup({ uid, email, group, suggested }: Props) {
    const { t } = useI18n();
    const [open, setOpen] = useState(false);
    const [value, setValue] = useState(group);
    const [error, setError] = useState("");
    const [pending, startTransition] = useTransition();

    const submit = (e: FormEvent) => {
        e.preventDefault();
        setError("");
        startTransition(async () => {
            try {
                const result = await setStudentGroup({ uid, email, group: value });
                if (result.ok) setOpen(false);
                else setError(t(ACTION_ERRORS[result.reason]));
            }
            catch { setError(t("profile.group.error")); }
        });
    };

    return (
        <>
            <Button
                variant="ghost"
                size="sm"
                isIconOnly
                aria-label={t("profile.group.edit")}
                title={t("profile.group.edit")}
                onClick={() => {
                    setValue(group || suggested);
                    setError("");
                    setOpen(true);
                }}
            >
                <Pencil size={16} aria-hidden />
            </Button>
            <Dialog open={open} onClose={() => setOpen(false)} pending={pending} title={t("profile.groupAdmin")} description={t("profile.group.hint")}>
                <form className={styles.form} onSubmit={submit}>
                    <label className="field">
                        {t("profile.group.field")}
                        <input
                            data-autofocus
                            className="input"
                            maxLength={MAX_STUDENT_GROUP}
                            value={value}
                            disabled={pending}
                            onChange={e => setValue(e.target.value)}
                        />
                    </label>
                    <FormError>{error}</FormError>
                    <DialogActions>
                        <Button variant="tertiary" disabled={pending} onClick={() => setOpen(false)}>{t("common.cancel")}</Button>
                        <Button type="submit" variant="primary" isPending={pending} disabled={value.trim() === group}>{t("common.save")}</Button>
                    </DialogActions>
                </form>
            </Dialog>
        </>
    );
}
