import { Eye } from "lucide-react";
import type { ReactNode } from "react";
import { BackLink } from "@/components/ui/layout/back-link";
import { Typography } from "@/components/ui/typography";
import styles from "./view-notice.module.css";

/** Строка над кабинетом студента: преподаватель смотрит его глазами, а не вошёл как он. */
export function ViewNotice({ back, children }: { back: { href: string; label: string }; children: ReactNode }) {
    return (
        <>
            <BackLink href={back.href}>{back.label}</BackLink>
            <Typography type="body" className={styles.notice}>
                <Eye size={16} aria-hidden />
                <span>{children}</span>
            </Typography>
        </>
    );
}
