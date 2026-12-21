"use client";

import { useState } from "react";
import { Trash2, X } from "lucide-react";
import { Dialog, DialogActions } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { useI18n } from "@/i18n/client";
import type { Run } from "./use-clear-ticket-links";
import styles from "./selection-bar.module.css";

type Props = {
  selected: number;
  /** Из выбранных: у скольких есть ссылка (только их затронет удаление). */
  withLink: number;
  run: Run | null;
  onClear: () => void;
  onDismissResult: () => void;
  onConfirmDelete: () => void;
};

/**
 * Плавающая панель действий над выбранными студентами. Три состояния:
 * выбор (счётчик и кнопки), выполнение (прогресс) и итог (результат).
 */
export function SelectionBar({
  selected,
  withLink,
  run,
  onClear,
  onDismissResult,
  onConfirmDelete,
}: Props) {
  const { t, plural } = useI18n();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const running = run?.phase === "running";

  return (
    <div
      className={styles.bar}
      role="region"
      aria-label={t("students.bar.region")}
    >
      <div className={styles.info} aria-live="polite">
        {run ? (
          <>
            <span className={styles.title}>
              {running ? t("students.bar.deleting") : t("students.bar.done")}
              <span className={styles.count}>
                {" "}
                {running
                  ? t("students.bar.progress", {
                      done: run.done + run.failed,
                      total: run.total,
                    })
                  : run.failed
                    ? t("students.bar.resultErrors", {
                        done: run.done,
                        failed: run.failed,
                      })
                    : t("students.bar.resultDone", { done: run.done })}
              </span>
            </span>
            {running && (
              <div className={styles.progress}>
                <Progress done={run.done + run.failed} total={run.total} />
              </div>
            )}
          </>
        ) : (
          <span className={styles.title}>
            {t("students.bar.selected")} <b>{selected}</b>
            {withLink < selected && (
              <span className={styles.count}>
                {" · "}
                {t("students.bar.withLink", { n: withLink })}
              </span>
            )}
          </span>
        )}
      </div>

      <div className={styles.actions}>
        {run ? (
          !running && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onDismissResult}
            >
              <X size={16} aria-hidden />
              {t("common.close")}
            </button>
          )
        ) : (
          <>
            <button type="button" className="btn btn-secondary" onClick={onClear}>
              {t("students.bar.clear")}
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => setConfirmOpen(true)}
              disabled={withLink === 0}
              title={
                withLink === 0 ? t("students.bar.noLinks") : undefined
              }
            >
              <Trash2 size={16} aria-hidden />
              {t("students.bar.deleteLink")}
            </button>
          </>
        )}
      </div>

      <Dialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title={t("students.bar.confirmTitle")}
      >
        <p className={styles.text}>
          {plural("students.bar.confirmText", withLink)}{" "}
          {t("students.bar.confirmRest")}
          {withLink < selected &&
            ` ${t("students.bar.confirmSkipped", { n: selected - withLink })}`}
        </p>

        <DialogActions>
          <button
            type="button"
            className="btn btn-secondary"
            data-autofocus
            onClick={() => setConfirmOpen(false)}
          >
            {t("common.cancel")}
          </button>
          <button
            type="button"
            className="btn btn-danger-fill"
            onClick={() => {
              setConfirmOpen(false);
              onConfirmDelete();
            }}
          >
            {t("common.delete")}
          </button>
        </DialogActions>
      </Dialog>
    </div>
  );
}
