import type { ReactNode } from "react";
import { Typography } from "@/components/ui/typography";
import styles from "./page-header.module.css";

type Props = {
    title: ReactNode;
    hint?: ReactNode;
    /** Главное действие страницы, справа от заголовка. */
    action?: ReactNode;
};

/** Заголовок страницы: одинаковый во всех разделах. */
export function PageHeader({ title, hint, action }: Props) {
    return (
        <header className={styles.header}>
            <div className={styles.text}>
                <Typography type="h1" className={styles.title}>{title}</Typography>
                {hint && <Typography type="body" color="muted" className={styles.hint}>{hint}</Typography>}
            </div>
            {action}
        </header>
    );
}

/** Вертикальный каркас страницы: ссылка назад, заголовок, содержимое. */
export function PageStack({ children }: { children: ReactNode }) {
    return <div className={styles.stack}>{children}</div>;
}
