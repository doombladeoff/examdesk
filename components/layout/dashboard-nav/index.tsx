"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef } from "react";
import { Ticket, User, Users, type LucideIcon } from "lucide-react";
import { cn } from "@/utils/cn";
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
    href: "/admin/assign-tickets",
    label: "Назначение",
    icon: Ticket,
    adminOnly: true,
  },
  {
    href: "/admin/students",
    label: "Студенты",
    icon: Users,
    adminOnly: true,
  },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function DashboardNav({ isAdmin }: Props) {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);
  const visibleItems = items.filter((item) => !item.adminOnly || isAdmin);

  /*
   * Скользящий индикатор делает CSS (translate и width с пружинным easing),
   * а здесь только измеряется активная ссылка. Данные пишутся прямо в DOM, без
   * состояния React: перерисовок нет, а в разметке с сервера у активной ссылки
   * уже есть такая же плашка (см. CSS), поэтому до гидратации ничего не мигает.
   */
  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;

    const place = () => {
      const link = nav.querySelector<HTMLElement>('[aria-current="page"]');
      if (!link) {
        delete nav.dataset.ready;
        return;
      }
      // getBoundingClientRect, а не offsetLeft/offsetWidth: те округляются до целых пикселей
      const navBox = nav.getBoundingClientRect();
      const box = link.getBoundingClientRect();
      nav.style.setProperty("--x", `${box.left - navBox.left - nav.clientLeft}px`);
      nav.style.setProperty("--w", `${box.width}px`);
      nav.dataset.ready = "";
    };

    place();
    // Переход включаем кадром позже: первая постановка индикатора без «заезда» слева
    const frame = requestAnimationFrame(() => {
      nav.dataset.animate = "";
    });
    const observer = new ResizeObserver(place);
    observer.observe(nav);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [pathname, isAdmin]);

  if (!isAdmin) return null;

  return (
    <nav ref={navRef} className={styles.nav} aria-label="Разделы" data-nav>
      <span className={styles.indicator} aria-hidden />
      {visibleItems.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);

        return (
          <Link
            key={href}
            href={href}
            onClick={(e) => {
              if (active) e.preventDefault();
            }}
            className={cn(styles.link, active && styles.active)}
            aria-current={active ? "page" : undefined}
            draggable={false}
          >
            <Icon className={styles.icon} aria-hidden />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
