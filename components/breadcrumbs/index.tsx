"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./breadcrumbs.module.css";

const labels: Record<string, string> = {
  admin: "Администрирование",
  answers: "Ответы",
  students: "Ученики",
  test: "Тестирование",
};

export default function Breadcrumbs() {
  const pathname = usePathname();

  const segments = pathname.split("/").filter(Boolean);

  // if (segments.length === 0) return null;

  return (
    <nav className={styles.breadcrumbs} aria-label="Хлебные крошки">
      <Link href="/" className={styles.link}>
        Главная
      </Link>

      {segments.map((segment, index) => {
        const href = `/${segments.slice(0, index + 1).join("/")}`;
        const isLast = index === segments.length - 1;
        const label = labels[segment] ?? segment;

        return (
          <span key={href} className={styles.item}>
            <span className={styles.separator}>/</span>

            {isLast ? (
              <span className={styles.current} aria-current="page">
                {label}
              </span>
            ) : (
              <Link href={href} className={styles.link}>
                {label}
              </Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}
