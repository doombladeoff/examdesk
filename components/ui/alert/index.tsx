"use client";

import { AnimatePresence } from "motion/react";
import { CircleAlert, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Collapse } from "../collapse";
import styles from "./alert.module.css";

type Props = {
  /** Короткий заголовок: что произошло. */
  title: string;
  /** Пояснение, если оно что-то добавляет. */
  children?: ReactNode;
  /** Вызывается после нажатия на крестик. */
  onClose?: () => void;
};

/**
 * Встроенное сообщение об ошибке (стиль danger) с крестиком справа.
 * Не модальное: по HIG alert прерывает работу, а здесь информация,
 * поэтому сообщение стоит в потоке страницы и не блокирует её.
 */
export function Alert({ title, children, onClose }: Props) {
  const [open, setOpen] = useState(true);

  const close = () => {
    setOpen(false);
    onClose?.();
  };

  return (
    <AnimatePresence initial={false}>
      {open && (
        <Collapse key="alert">
          {/* Отступ внутри Collapse: он схлопывается вместе с блоком */}
          <div className={styles.wrap}>
            <div className={styles.alert} role="alert">
              <CircleAlert className={styles.icon} size={22} aria-hidden />

              <div className={styles.body}>
                <p className={styles.title}>{title}</p>
                {children && <p className={styles.text}>{children}</p>}
              </div>

              <button
                type="button"
                className={styles.close}
                onClick={close}
                aria-label="Закрыть сообщение"
              >
                <X size={18} aria-hidden />
              </button>
            </div>
          </div>
        </Collapse>
      )}
    </AnimatePresence>
  );
}
