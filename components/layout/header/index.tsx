import Link from "next/link";
import { Suspense } from "react";
import { GraduationCap, LogOut } from "lucide-react";
import { signOutAction } from "@/app/actions";
import { getSession } from "@/lib/session";
import { cn } from "@/utils/cn";
import { Skeleton, sk } from "../../ui/skeleton";
import ThemeToggle from "../theme-toggle";
import styles from "./header.module.css";

export function Header() {
  return (
    <header className={styles.header}>
      <Link href="/" className={styles.logoIcon}>
        <span className={styles.logo} aria-hidden>
          <GraduationCap />
        </span>

        <span className={styles.name}>
          Exam<span className={styles.accent}>Desk</span>
        </span>
      </Link>

      <nav className={styles.nav} aria-label="Основная навигация">
        <ThemeToggle />
        {/* Скелетон держит место кнопки, пока читается сессия */}
        <Suspense fallback={<Skeleton className={sk.logout} />}>
          <LogOutButton />
        </Suspense>
      </nav>
    </header>
  );
}

async function LogOutButton() {
  const session = await getSession();
  if (!session) return null;

  return (
    <form action={signOutAction}>
      <button
        className={cn("btn btn-danger", styles.authButton)}
        type="submit"
      >
        <LogOut size={16} aria-hidden />
        <span className={styles.authLabel}>Выйти</span>
      </button>
    </form>
  );
}
