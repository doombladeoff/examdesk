import { Typography } from "@/components/ui/typography";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import styles from "./empty-state.module.css";

type Props = {
    icon: LucideIcon;
    title: string;
    children?: ReactNode;
    action?: ReactNode;
};

export function EmptyState({ icon: Icon, title, children, action }: Props) {
    return (
        <div className={styles.root} role="status">
            <Icon className={styles.icon} aria-hidden />
            <Typography type="body" className={styles.title}>{title}</Typography>
            {children && <Typography type="body-sm" color="muted" className={styles.text}>{children}</Typography>}
            {action && <div className={styles.action}>{action}</div>}
        </div>
    );
}
