import type { ReactNode } from "react";
import { cn } from "@/utils/styles/cn";
import styles from "./status-pill.module.css";

type Props = {
    /** ok: идёт сейчас; neutral: не начат; danger: требует внимания. */
    tone?: "ok" | "neutral" | "danger";
    children: ReactNode;
    className?: string;
};

/** Состояние экзамена. Цвет дублируется текстом, поэтому не единственный признак. */
export function StatusPill({ tone = "neutral", children, className }: Props) {
    return (
        <span className={cn(styles.pill, className)} data-tone={tone}>
            <i aria-hidden />
            {children}
        </span>
    );
}
