"use client";

import { Button } from "@/components/ui/button";
import { useState, useTransition } from "react";
import { Pencil } from "lucide-react";
import { renameExam } from "./exam-actions";
import { Dialog, DialogActions } from "@/components/ui/dialog";
import { FormError } from "@/components/ui/form-error";
import { useI18n } from "@/i18n/client";
import styles from "./rename-exam.module.css";

export function RenameExam({ name }: { name: string }) {
    const { t } = useI18n();
    const [open, setOpen] = useState(false);
    const [value, setValue] = useState(name);
    const [error, setError] = useState(false);
    const [pending, startTransition] = useTransition();

    return (
        <>
            <Button
                type="button"
                variant="default"
                onClick={() => {
                    setValue(name);
                    setError(false);
                    setOpen(true);
                }}
            >
                <Pencil size={16} aria-hidden />
                {t("home.renameExam")}
            </Button>
            <Dialog
                open={open}
                onClose={() => setOpen(false)}
                pending={pending}
                title={t("home.renameExam")}
            >
                <form
                    className={styles.form}
                    onSubmit={(e) => {
                        e.preventDefault();
                        startTransition(async () => {
                            setError(false);
                            try {
                                await renameExam(value);
                                setOpen(false);
                            }
                            catch {
                                setError(true);
                            }
                        });
                    }}
                >
                    <label className="field">
                        {t("home.examName")}
                        <input
                            className="input"
                            value={value}
                            maxLength={120}
                            required
                            data-autofocus
                            disabled={pending}
                            onChange={e => setValue(e.target.value)}
                        />
                    </label>
                    <FormError>{error && t("home.examError")}</FormError>
                    <DialogActions>
                        <Button
                            type="button"
                            variant="tertiary"
                            disabled={pending}
                            onClick={() => setOpen(false)}
                        >
                            {t("common.cancel")}
                        </Button>
                        <Button
                            type="submit"
                            variant="primary"
                            disabled={pending || !value.trim() || value.trim() === name}
                        >
                            {t("common.save")}
                        </Button>
                    </DialogActions>
                </form>
            </Dialog>
        </>
    );
}
