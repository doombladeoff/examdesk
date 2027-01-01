import { Activity, ClipboardList, House, Presentation, ShieldCheck, Ticket, Users, type LucideIcon } from "lucide-react";
import type { MessageKey } from "@/i18n/types";
import { LEAVE_TRACKING_ENABLED } from "@/utils/tracking/leave-tracking";

export type NavItem = { href: string; label: MessageKey; icon: LucideIcon };

export const HOME_ITEM: NavItem = { href: "/", label: "shell.nav.home", icon: House };

/** Разделы администратора: общие для бокового меню и меню на телефоне. */
export const MANAGEMENT_ITEMS: NavItem[] = [
    { href: "/exam", label: "shell.nav.exam", icon: ClipboardList },
    ...(LEAVE_TRACKING_ENABLED ? [{ href: "/exam/tracking", label: "shell.nav.tracking", icon: Activity } as const] : []),
    { href: "/admin/ticket-sets", label: "shell.nav.tickets", icon: Ticket },
    { href: "/admin/students", label: "shell.nav.students", icon: Users },
    { href: "/admin/teachers", label: "shell.nav.teachers", icon: Presentation },
    { href: "/admin/access", label: "shell.nav.access", icon: ShieldCheck },
];

export function isActiveItem(href: string, pathname: string) {
    if (href === "/") return pathname === "/";
    // Трекинг лежит внутри /exam, но это отдельный раздел
    if (href === "/exam" && pathname.startsWith("/exam/tracking")) return false;
    return pathname === href || pathname.startsWith(href + "/");
}
