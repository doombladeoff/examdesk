import { GraduationCap } from "lucide-react";
import { cn } from "@/utils/styles/cn";
import styles from "./logo-mark.module.css";

/** Плитка с логотипом: в шапке (md) и на экранах входа (lg). */
export function LogoMark({ size = "md" }: { size?: "md" | "lg" }) {
    return (
        <span className={cn(styles.mark, size === "lg" && styles.lg)} aria-hidden>
            <GraduationCap />
        </span>
    );
}
