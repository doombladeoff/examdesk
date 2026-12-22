"use client";

import { Typography } from "@/components/ui/typography";
import { Button } from "@/components/ui/button";
import { useState, useTransition } from "react";
import Link from "next/link";
import { ClipboardList, Play, Square } from "lucide-react";
import { setExamActive } from "@/app/exam-actions";
import { useI18n } from "@/i18n/client";
import styles from "./exam-control.module.css";
import { RenameExam } from "./rename-exam";

export function ExamControl({ initialActive, name }: { initialActive: boolean; name: string }) {
    const { t } = useI18n();
    const [active, setActive] = useState(initialActive);
    const [error, setError] = useState(false);
    const [pending, startTransition] = useTransition();

    return (
        <section className={styles.card} aria-busy={pending}>
            <div className={styles.info}>
                <span className={styles.icon} aria-hidden><ClipboardList size={24} /></span>
                <div className={styles.name}>
                    <Typography type="body-xs" color="muted">{t("home.currentExam")}</Typography>
                    <Typography type="h3" as="h2">{name || t("home.examTitle")}</Typography>
                </div>
                <span className={styles.status} data-active={active} role="status">
                    <i aria-hidden />
                    {active ? t("home.examActive") : t("home.examInactive")}
                </span>
            </div>
            <div className={styles.actions}>
                {name && <RenameExam name={name} />}
                <Button
                    type="button"
                    variant={active ? "danger" : "primary"}
                    disabled={pending || (!active && !name)}
                    onClick={() => startTransition(async () => {
                        setError(false);
                        try {
                            setActive(await setExamActive(!active));
                        }
                        catch {
                            setError(true);
                        }
                    })}
                >
                    {active ? <Square size={16} aria-hidden /> : <Play size={16} aria-hidden />}
                    {active ? t("home.finishExam") : t("home.startExam")}
                </Button>
                {!active && !name && <Link className={styles.setupLink} href="/admin/assign-tickets">{t("home.examNameRequired")}</Link>}
            </div>
            {error && <Typography type="body" className="form-error" role="alert">{t("home.examError")}</Typography>}
        </section>
    );
}
