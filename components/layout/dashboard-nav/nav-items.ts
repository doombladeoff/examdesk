import { Activity, ClipboardList, House, Presentation, Ticket, Users, type LucideIcon } from "lucide-react";
import type { MessageKey } from "@/i18n/types";

export type NavItem = { href: string; label: MessageKey; icon: LucideIcon };

export const HOME_ITEM: NavItem = { href: "/", label: "shell.nav.home", icon: House };

/** Разделы администратора: общие для бокового меню и меню на телефоне. */
export const MANAGEMENT_ITEMS: NavItem[] = [
    { href: "/exam", label: "shell.nav.exam", icon: ClipboardList },
    { href: "/exam/tracking", label: "shell.nav.tracking", icon: Activity },
    { href: "/admin/ticket-sets", label: "shell.nav.tickets", icon: Ticket },
    { href: "/admin/students", label: "shell.nav.students", icon: Users },
    { href: "/admin/teachers", label: "shell.nav.teachers", icon: Presentation },
];

export function isActiveItem(href: string, pathname: string) {
    if (href === "/") return pathname === "/";
    // Трекинг лежит внутри /exam, но это отдельный раздел
    if (href === "/exam" && pathname.startsWith("/exam/tracking")) return false;
    return pathname === href || pathname.startsWith(href + "/");
}
