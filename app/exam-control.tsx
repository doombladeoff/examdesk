"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ClipboardList, Play, Square } from "lucide-react";
import { setExamActive } from "@/app/exam-actions";
import { useI18n } from "@/i18n/client";
import styles from "./home.module.css";
import { RenameExam } from "./rename-exam";

export function ExamControl({ initialActive, name }: { initialActive: boolean; name: string }) {
  const { t } = useI18n();
  const [active, setActive] = useState(initialActive);
  const [error, setError] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <section className={styles.examControl}>
      <div className={styles.examInfo}>
        <span className={styles.actionIcon} aria-hidden><ClipboardList size={22} /></span>
        <div>
          <h2 className={styles.examTitle}>{name || t("home.examTitle")}</h2>
          <p className={styles.examState} data-active={active}>{active ? t("home.examActive") : t("home.examInactive")}</p>
        </div>
      </div>
      <div className={styles.examActions}>
      {name && <RenameExam name={name} />}
      <button
        type="button"
        className={active ? "btn btn-danger" : "btn btn-primary"}
        disabled={pending || (!active && !name)}
        onClick={() => startTransition(async () => {
          setError(false);
          try {
            setActive(await setExamActive(!active));
          } catch {
            setError(true);
          }
        })}
      >
        {active ? <Square size={16} aria-hidden /> : <Play size={16} aria-hidden />}
        {active ? t("home.finishExam") : t("home.startExam")}
      </button>
      </div>
      {!active && !name && <Link href="/admin/assign-tickets">{t("home.examNameRequired")}</Link>}
      {error && <p className="form-error" role="alert">{t("home.examError")}</p>}
    </section>
  );
}
