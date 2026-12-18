"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import * as m from "motion/react-m";
import {
  FileSpreadsheet,
  Link2,
  Ticket,
  Users,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/utils/cn";
import { stagger } from "@/utils/css";
import { spring } from "@/utils/motion";
import styles from "./dashboard-nav.module.css";

type Props = {
  isAdmin: boolean;
};

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  adminOnly?: boolean;
};

// Подписи названы по содержимому раздела
const items: NavItem[] = [
  { href: "/", label: "Мой билет", icon: Ticket },
  {
    href: "/admin/answers",
    label: "Ответы",
    icon: FileSpreadsheet,
    adminOnly: true,
  },
  {
    href: "/admin/tickets",
    label: "Ссылки на билеты",
    icon: Link2,
    adminOnly: true,
  },
  {
    href: "/admin/students",
    label: "Студенты",
    icon: Users,
    adminOnly: true,
  },
];

const MotionLink = m.create(Link);

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function DashboardNav({ isAdmin }: Props) {
  const pathname = usePathname();
  const visibleItems = items.filter((item) => !item.adminOnly || isAdmin);

  return (
    <nav className={styles.navContent} aria-label="Личный кабинет">
      <p
        className={cn("eyebrow fade-in", styles.title)}
        style={stagger(1)}
        aria-hidden
      >
        Личный кабинет
      </p>

      {visibleItems.map(({ href, label, icon: Icon }, index) => {
        const active = isActive(pathname, href);

        return (
          <MotionLink
            key={href}
            href={href}
            onClick={(e) => {
              // Уже на этой странице: запрос на сервер не нужен
              if (active) e.preventDefault();
            }}
            whileTap={{ scale: 0.98 }}
            className={cn(styles.link, "fade-in", active && styles.active)}
            style={stagger(index + 2)}
            aria-current={active ? "page" : undefined}
          >
            {active && (
              <m.span
                layoutId="dashboard-nav-indicator"
                className={styles.indicator}
                transition={spring.default}
                aria-hidden
              />
            )}
            <Icon className={styles.icon} aria-hidden />
            <span>{label}</span>
          </MotionLink>
        );
      })}
    </nav>
  );
}
