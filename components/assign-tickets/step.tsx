import { Typography } from "@/components/ui/typography";
import type { ReactNode } from "react";
import styles from "./assign-tickets.module.css";

type Props = {
    number: number;
    title: string;
    description: string;
    children: ReactNode;
};

/** Блок страницы «Назначение билетов»: номер шага, заголовок и пояснение. */
export function Step({ number, title, description, children }: Props) {
    return (
        <section className={styles.step} aria-labelledby={`step-${number}`}>
            <header className={styles.head}>
                <span className={styles.number} aria-hidden>
                    {number}
                </span>
                <div>
                    <Typography type="h4" as="h2" id={`step-${number}`} className={styles.title}>
                        {title}
                    </Typography>
                    <Typography type="body-sm" color="muted" className={`lead ${styles.description}`}>{description}</Typography>
                </div>
            </header>
            {children}
        </section>
    );
}
