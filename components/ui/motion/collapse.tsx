"use client";

import { useState, type ReactNode } from "react";
import styles from "./collapse.module.css";

/**
 * Плавно раскрывает и скрывает содержимое на одном CSS.
 * Закрытый блок не оставляет в разметке ничего: на это рассчитывают правила :empty.
 * Содержимое, открытое с самого начала, показывается без анимации.
 */
export function Collapse({ open, children }: { open: boolean; children: ReactNode }) {
    const [mounted, setMounted] = useState(open);
    const [animated, setAnimated] = useState(false);
    // При скрытии children уже может не быть: до конца анимации показываем прежние
    const [shown, setShown] = useState(children);

    if (open && !mounted) {
        setMounted(true);
        setAnimated(true);
    }
    if (open && shown !== children) setShown(children);

    if (!open && !mounted) return null;

    return (
        <div
            className={styles.collapse}
            data-open={open}
            data-animated={animated || undefined}
            onTransitionEnd={(e) => {
                // Переходы кнопок внутри всплывают сюда же
                if (!open && e.target === e.currentTarget && e.propertyName === "opacity") setMounted(false);
            }}
        >
            <div className={styles.inner}>{open ? children : shown}</div>
        </div>
    );
}
