"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Ticket } from "lucide-react";
import { FileSpreadsheet, Users, type LucideIcon } from "lucide-react";
import styles from "./dashboard-nav.module.css";

type Props = {
  isAdmin: boolean;
};

interface pathItems {
  href: string;
  label: string;
  icon: LucideIcon;
  adminOnly?: boolean;
}

const items: pathItems[] = [
  {
    href: "/",
    label: "Мой билет",
    icon: Ticket,
  },
  {
    href: "/admin/answers",
    label: "Ответы",
    icon: FileSpreadsheet,
    adminOnly: true,
  },
  { href: "/admin/students", label: "Студенты", icon: Users, adminOnly: true },
];

export function DashboardNav({ isAdmin }: Props) {
  const pathname = usePathname();

  const visibleItems = items.filter((item) => !item.adminOnly || isAdmin);

  const isActive = (href: string) => {
    if (href === "/") {
      return pathname === "/";
    }

    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <aside className={styles.nav}>
      <p className={styles.title}>Личный кабинет</p>

      {visibleItems.map(({ href, label, icon: Icon }, index) => {
        const active = isActive(href);

        return (
          <Link
            key={href}
            href={href}
            style={
              index > 0 ? { animationDelay: `${index * 200}ms` } : undefined
            }
            className={`${styles.link} ${
              active ? styles.active : ""
            } ${index > 0 ? styles.animated : ""}`}
            aria-current={active ? "page" : undefined}
          >
            <Icon className={styles.icon} aria-hidden />
            <span>{label}</span>
          </Link>
        );
      })}
    </aside>
  );
}
