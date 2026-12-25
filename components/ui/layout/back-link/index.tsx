import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";
import styles from "./back-link.module.css";

/** Ссылка «назад» над заголовком страницы. */
export function BackLink({ href, children }: { href: string; children: ReactNode }) {
    return (
        <Link href={href} className={styles.link}>
            <ChevronLeft size={20} aria-hidden />
            {children}
        </Link>
    );
}
