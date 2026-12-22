import type { CSSProperties } from "react";
import { cn } from "@/utils/cn";
import styles from "./skeleton.module.css";

/** Классы-размеры скелетонов: <Skeleton className={sk.ticketTitle} /> */
export { styles as sk };

type Props = {
    className?: string;
    style?: CSSProperties;
};

export function Skeleton({ className, style }: Props) {
    return (
        <div className={cn(styles.bone, className)} style={style} aria-hidden />
    );
}
