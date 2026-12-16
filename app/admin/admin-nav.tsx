"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FileSpreadsheet, Users, type LucideIcon } from "lucide-react";
import styles from "./admin-nav.module.css";

const items: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/admin/answers", label: "Ответы", icon: FileSpreadsheet },
  { href: "/admin/students", label: "Студенты", icon: Users },
];

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav className={styles.nav} aria-label="Разделы админ-панели">
      <p className={styles.title}>Админ-панель</p>
      {items.map(({ href, label, icon: IconComponent }) => (
        <Link
          key={href}
          href={href}
          className={styles.link}
          aria-current={pathname.startsWith(href) ? "page" : undefined}
        >
          <IconComponent className={styles.icon} aria-hidden />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}
