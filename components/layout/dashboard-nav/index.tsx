"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import * as m from "motion/react-m";
import { Link2, Ticket, User, Users, type LucideIcon } from "lucide-react";
import { cn } from "@/utils/cn";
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

const items: NavItem[] = [
  { href: "/", label: "Профиль", icon: User },
  {
    href: "/admin/answers",
    label: "Ответы",
    icon: Ticket,
    adminOnly: true,
  },
  {
    href: "/admin/tickets",
    label: "Билеты",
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

  if (!isAdmin) return null;

  return (
    <nav className={styles.nav} aria-label="Разделы" data-nav>
      {visibleItems.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);

        return (
          <MotionLink
            key={href}
            href={href}
            onClick={(e) => {
              if (active) e.preventDefault();
            }}
            whileTap={{ scale: 0.96 }}
            className={cn(styles.link, active && styles.active)}
            aria-current={active ? "page" : undefined}
            draggable={false}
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
