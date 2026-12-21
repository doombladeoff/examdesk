"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { cn } from "@/utils/cn";
import styles from "./dialog.module.css";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  /** Пока идёт запрос, окно нельзя закрыть (Escape, фон, крестик). */
  pending?: boolean;
  children: ReactNode;
};

/**
 * Модальное окно на нативном <dialog>: фокус остаётся внутри,
 * Escape закрывает, фон под окном неактивен.
 * Элемент с атрибутом data-autofocus получает фокус при открытии.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  pending = false,
  children,
}: Props) {
  const { t } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
      dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby={titleId}
      onCancel={(e) => pending && e.preventDefault()}
      onClose={onClose}
      onClick={(e) => {
        // Клик по затемнению
        if (e.target === e.currentTarget && !pending) onClose();
      }}
    >
      <div className={styles.sheet}>
        <div className={styles.header}>
          <div>
            <h2 id={titleId} className={styles.title}>
              {title}
            </h2>
            {description && <p className={styles.description}>{description}</p>}
          </div>
          <button
            type="button"
            className={styles.close}
            onClick={onClose}
            disabled={pending}
            aria-label={t("common.close")}
          >
            <X size={16} aria-hidden />
          </button>
        </div>

        {children}
      </div>
    </dialog>
  );
}

/** Ряд кнопок внизу окна. */
export function DialogActions({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cn(styles.actions, className)}>{children}</div>;
}
