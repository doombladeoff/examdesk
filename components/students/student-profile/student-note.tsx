"use client";

import { useState, useTransition } from "react";
import profile from "@/components/profile/profile.module.css";
import { Button } from "@/components/ui/actions/button";
import { LocalTime } from "@/components/ui/data/local-time";
import { FormError } from "@/components/ui/forms/form-error";
import { Section } from "@/components/ui/layout/section";
import { useI18n } from "@/i18n/client";
import { saveStudentNote } from "@/lib/actions/students";
import type { StudentNote as Note } from "@/lib/students/student-notes";
import { cn } from "@/utils/styles/cn";
import { MAX_STUDENT_NOTE } from "@/utils/validation/exam-validation";
import { ACTION_ERRORS } from "./action-errors";
import styles from "./student-profile.module.css";

/** Заметка о студенте. Её видят только преподаватели. */
export function StudentNote({ uid, note }: { uid: string; note: Note }) {
    const { t } = useI18n();
    const [text, setText] = useState(note.text);
    const [error, setError] = useState("");
    const [pending, startTransition] = useTransition();
    const changed = text.trim() !== note.text;

    const save = () => startTransition(async () => {
        setError("");
        try {
            const result = await saveStudentNote({ uid, text });
            if (!result.ok) setError(t(ACTION_ERRORS[result.reason]));
        }
        catch { setError(t("profile.note.error")); }
    });

    return (
        <Section id="student-note" title={t("profile.note.title")}>
            <div className={cn(profile.card, styles.note)}>
                <textarea
                    className={cn("input", styles.noteField)}
                    aria-labelledby="student-note"
                    placeholder={t("profile.note.placeholder")}
                    maxLength={MAX_STUDENT_NOTE}
                    rows={5}
                    value={text}
                    disabled={pending}
                    onChange={e => setText(e.target.value)}
                />
                <FormError>{error}</FormError>
                <div className={styles.noteFoot}>
                    <span className={styles.sub}>
                        {note.updatedAt
                            ? (
                                    <>
                                        {note.updatedBy && `${note.updatedBy}, `}
                                        <LocalTime iso={note.updatedAt} />
                                    </>
                                )
                            : t("profile.note.hint")}
                    </span>
                    <Button variant="secondary" disabled={!changed || pending} isPending={pending} onClick={save}>
                        {t("common.save")}
                    </Button>
                </div>
            </div>
        </Section>
    );
}
