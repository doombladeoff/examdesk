"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/admin/answers", label: "Ответы" },
  { href: "/admin/students", label: "Студенты" },
];

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav className="side-nav" aria-label="Разделы админ-панели">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={pathname.startsWith(item.href) ? "page" : undefined}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
