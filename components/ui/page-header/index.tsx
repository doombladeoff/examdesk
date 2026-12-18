import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";
import styles from "./page-header.module.css";

type Props = {
  title: string;
  description?: string;
  /** Ссылка назад */
  back?: { href: string; label: string };
  /* Слева от заголовка (например, аватар). */
  leading?: ReactNode;
  /* Справа от заголовка (кнопки). */
  actions?: ReactNode;
};

export function PageHeader({
  title,
  description,
  back,
  leading,
  actions,
}: Props) {
  return (
    <header className={styles.header}>
      {back && (
        <Link href={back.href} className={styles.back}>
          <ChevronLeft size={20} aria-hidden />
          {back.label}
        </Link>
      )}

      <div className={styles.row}>
        {leading}
        <div className={styles.text}>
          <h1 className={styles.title}>{title}</h1>
          {description && <p className={styles.description}>{description}</p>}
        </div>
        {actions}
      </div>
    </header>
  );
}
