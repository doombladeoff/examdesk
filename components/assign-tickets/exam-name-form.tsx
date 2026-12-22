"use client";

import { Typography } from "@/components/ui/typography";
import { Button } from "@/components/ui/button";
import { useState, useTransition } from "react";
import { Check } from "lucide-react";
import { saveExamName } from "@/app/exam-actions";
import { useI18n } from "@/i18n/client";
import styles from "./exam-name-form.module.css";

export function ExamNameForm({ initialName }: { initialName: string }) {
    const { t } = useI18n();
    const [name, setName] = useState(initialName);
    const [saved, setSaved] = useState(initialName);
    const [error, setError] = useState(false);
    const [pending, startTransition] = useTransition();
    const isSaved = !!saved && name.trim() === saved && !error && !pending;
    return (
        <form
            className={`card ${styles.form}`}
            onSubmit={(e) => {
                e.preventDefault();
                startTransition(async () => {
                    setError(false);
                    try {
                        const value = await saveExamName(name);
                        setName(value);
                        setSaved(value);
                    }
                    catch { setError(true); }
                });
            }}
        >
            <div className="field">
                <label htmlFor="exam-name">{t("home.examName")}</label>
                <input
                    id="exam-name"
                    className="input"
                    value={name}
                    maxLength={120}
                    required
                    disabled={pending}
                    onChange={(e) => {
                        setName(e.target.value);
                        setError(false);
                    }}
                />
            </div>
            <div className={styles.buttonSlot}>
                <Button
                    variant="primary"
                    className={`${styles.saveButton} ${pending ? styles.pendingButton : ""} ${isSaved ? styles.savedButton : ""}`}
                    type="submit"
                    disabled={pending || !name.trim() || isSaved}
                    aria-busy={pending}
                    aria-label={t(isSaved ? "common.saved" : "common.save")}
                >
                    {pending
                        ? <span className={styles.spinner} aria-hidden />
                        : (
                                <>
                                    {isSaved && <Check size={18} aria-hidden />}
                                    {t(isSaved ? "common.saved" : "common.save")}
                                </>
                            )}
                </Button>
            </div>
            {error && <Typography type="body" className="form-error" role="alert">{t("home.examError")}</Typography>}
        </form>
    );
}
