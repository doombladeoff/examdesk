import type { ReactNode } from "react";
import { Typography } from "@/components/ui/typography";
import styles from "./home-section.module.css";

type Props = {
    /** id заголовка: по нему секция называется для скринридера. */
    id: string;
    title: string;
    /** Действие со всей секцией, справа от заголовка. */
    action?: ReactNode;
    children: ReactNode;
};

/** Секция главной: заголовок над карточкой. */
export function HomeSection({ id, title, action, children }: Props) {
    return (
        <section className={styles.section} aria-labelledby={id}>
            <div className={styles.head}>
                <Typography type="h4" as="h2" id={id}>{title}</Typography>
                {action}
            </div>
            {children}
        </section>
    );
}
