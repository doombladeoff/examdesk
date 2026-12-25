"use client";

import { useId, useState, useTransition } from "react";
import { Copy } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { Dialog, DialogActions } from "@/components/ui/overlay/dialog";
import { FormError } from "@/components/ui/forms/form-error";
import { useI18n } from "@/i18n/client";
import { copyExam } from "@/lib/actions/exams";
import type { Exam } from "@/lib/exams/exams";
import { MAX_EXAM_NAME } from "@/utils/validation/exam-validation";
import styles from "@/components/exams/form/exam-form.module.css";

/** Копия экзамена для другой группы: тот же PDF, пустой список студентов. */
export function CopyExam({ exam, disabled }: { exam: Pick<Exam, "id" | "name">; disabled: boolean }) {
    const { t } = useI18n();
    const id = useId();
    const [open, setOpen] = useState(false);
    const [name, setName] = useState("");
    const [error, setError] = useState<"name" | "copy" | null>(null);
    const [pending, startTransition] = useTransition();

    const copy = () => {
        if (!name.trim()) {
            setError("name");
            return;
        }
        startTransition(async () => {
            setError(null);
            try {
                await copyExam(exam.id, name);
                setOpen(false);
            }
            catch { setError("copy"); }
        });
    };

    return (
        <>
            <Button
                variant="ghost"
                isIconOnly
                disabled={disabled}
                aria-label={`${t("home.copyExam")}: ${exam.name}`}
                title={t("home.copyExam")}
                onClick={() => {
                    setName(t("home.copyExamName", { name: exam.name }).slice(0, MAX_EXAM_NAME));
                    setError(null);
                    setOpen(true);
                }}
            >
                <Copy size={18} aria-hidden />
            </Button>
            <Dialog
                open={open}
                onClose={() => setOpen(false)}
                pending={pending}
                title={t("home.copyExamTitle")}
                description={t("home.copyExamDescription", { name: exam.name })}
            >
                <div className={styles.fieldGroup}>
                    <label className="field" htmlFor={`${id}-name`}>{t("home.copyExamField")}</label>
                    <input
                        id={`${id}-name`}
                        className="input"
                        data-autofocus
                        value={name}
                        maxLength={MAX_EXAM_NAME}
                        disabled={pending}
                        aria-invalid={error === "name" || undefined}
                        aria-describedby={`${id}-error`}
                        onChange={(e) => {
                            setName(e.target.value);
                            setError(null);
                        }}
                        onKeyDown={e => e.key === "Enter" && copy()}
                    />
                </div>
                <div id={`${id}-error`}>
                    <FormError>{error && t(error === "name" ? "home.errorName" : "home.copyExamError")}</FormError>
                </div>
                <DialogActions>
                    <Button variant="tertiary" disabled={pending} onClick={() => setOpen(false)}>{t("common.cancel")}</Button>
                    <Button variant="primary" isPending={pending} onClick={copy}>
                        {!pending && <Copy size={16} aria-hidden />}
                        {t("home.copyExamApply")}
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
}
