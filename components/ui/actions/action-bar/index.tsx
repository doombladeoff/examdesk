import type { ReactNode } from "react";
import styles from "./action-bar.module.css";

/** Плавающая панель действий над выбранными строками: слева состояние, справа кнопки. */
export function ActionBar({ label, info, children }: { label: string; info: ReactNode; children: ReactNode }) {
    return (
        <div className={styles.bar} role="region" aria-label={label}>
            <div className={styles.info} aria-live="polite">{info}</div>
            <div className={styles.actions}>{children}</div>
        </div>
    );
}
