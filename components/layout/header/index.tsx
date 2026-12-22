import Link from "next/link";
import { Suspense } from "react";
import { LogoMark } from "@/components/ui/logo-mark";
import { Skeleton, sk } from "@/components/ui/skeleton";
import { LanguageSwitch } from "../language-switch";
import ThemeToggle from "../theme-toggle";
import { Account } from "./account";
import styles from "./header.module.css";

/**
 * Верхняя панель. Логотип и переключатель темы статичны и уходят сразу,
 * навигация и аккаунт зависят от сессии и приходят потоком под скелетонами.
 */
export function Header() {
    return (
        <header className={styles.header}>
            <div className={styles.inner}>
                <Link href="/" className={styles.brand} aria-label="ExamDesk">
                    <LogoMark />
                    <span className={styles.name}>
                        Exam
                        <span className={styles.accent}>Desk</span>
                    </span>
                </Link>

                <div className={styles.actions}>
                    <LanguageSwitch />
                    <ThemeToggle />
                    <Suspense fallback={<Skeleton className={sk.account} />}>
                        <Account />
                    </Suspense>
                </div>
            </div>
        </header>
    );
}
