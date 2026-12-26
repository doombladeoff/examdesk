import type { ReactNode } from "react";
import styles from "./profile.module.css";

/** Строка сведений: подпись, значение и необязательная кнопка после него. */
export function ProfileRow({ label, action, children }: { label: string; action?: ReactNode; children: ReactNode }) {
    return (
        <div className={styles.row}>
            <dt>{label}</dt>
            <dd>
                {children}
                {action}
            </dd>
        </div>
    );
}
