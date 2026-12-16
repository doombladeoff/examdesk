import Link from "next/link";
import { getSession } from "@/lib/session";
import { signOutAction } from "@/app/actions";
import { GraduationCap, LogOut, LogIn } from "lucide-react";
import styles from "./header.module.css";
import ThemeToggle from "../theme-toggle";

export async function SiteHeader() {
  const session = await getSession();

  return (
    <header className={styles.bar}>
      <Link href="/" className={styles.brand}>
        <span className={styles.logo} aria-hidden>
          <GraduationCap />
        </span>

        <span className={styles.name}>
          Exam<span className={styles.accent}>Desk</span>
        </span>
      </Link>

      <nav className={styles.nav} aria-label="Основная навигация">
        <ThemeToggle />

        {session ? (
          <form action={signOutAction}>
            <button
              className={`${styles.authButton} ${styles.logoutButton}`}
              type="submit"
            >
              <LogOut size={16} aria-hidden />
              <span>Выйти</span>
            </button>
          </form>
        ) : (
          <Link href="/login?next=/" className={styles.authButton}>
            <LogIn size={16} aria-hidden />
            <span>Войти</span>
          </Link>
        )}
      </nav>
    </header>
  );
}
