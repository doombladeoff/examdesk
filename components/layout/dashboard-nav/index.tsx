"use client";

import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { Activity, ChevronDown, ClipboardList, House, Menu, PanelLeftClose, PanelLeftOpen, Users, type LucideIcon } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { Avatar } from "@/components/ui/avatar";
import { AccountClient } from "@/components/layout/header/account-client";
import type { MessageKey } from "@/i18n/types";
import styles from "./dashboard-nav.module.css";

type Item = { href: string; label: MessageKey; icon: LucideIcon };
const home: Item = { href: "/", label: "shell.nav.home", icon: House };
const exam: Item = { href: "/exam", label: "shell.nav.exam", icon: ClipboardList };
const tracking: Item = { href: "/exam/tracking", label: "shell.nav.tracking", icon: Activity };
const students: Item = { href: "/admin/students", label: "shell.nav.students", icon: Users };

const collapseKey = "dashboard-nav-collapsed";
const collapseListeners = new Set<() => void>();
let memoryCollapsed = false;
function getCollapsed() {
    try {
        return localStorage.getItem(collapseKey) === "true";
    }
    catch {
        return memoryCollapsed;
    }
}
function subscribeCollapsed(listener: () => void) {
    collapseListeners.add(listener);
    window.addEventListener("storage", listener);
    return () => {
        collapseListeners.delete(listener);
        window.removeEventListener("storage", listener);
    };
}
function setCollapsedPreference(value: boolean) {
    memoryCollapsed = value;
    try {
        localStorage.setItem(collapseKey, String(value));
    }
    catch { /* Storage unavailable */ }
    collapseListeners.forEach(listener => listener());
}
const getServerCollapsed = () => false;

export function DashboardNav({ isAdmin, account, signOutAction }: {
    isAdmin: boolean;
    account: { name?: string; email?: string; photo?: string };
    signOutAction: () => Promise<void>;
}) {
    const { t } = useI18n();
    const pathname = usePathname();
    const [mobileOpen, setMobileOpen] = useState(false);
    const collapsed = useSyncExternalStore(subscribeCollapsed, getCollapsed, getServerCollapsed);

    function changeCollapsed(value: boolean) {
        setCollapsedPreference(value);
    }

    function link({ href, label, icon: Icon }: Item) {
        const active = href === "/exam" && pathname.startsWith("/exam/tracking")
            ? false
            : href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
        return (
            <Link
                href={href}
                className={styles.link}
                data-active={active}
                aria-label={t(label)}
                title={collapsed ? t(label) : undefined}
                aria-current={active ? "page" : undefined}
                onClick={() => setMobileOpen(false)}
            >
                <span className={styles.linkIcon}><Icon size={19} aria-hidden /></span>
                <span className={styles.linkLabel}>{t(label)}</span>
            </Link>
        );
    }

    return (
        <nav className={styles.nav} aria-label={t("shell.nav.aria")} data-nav data-collapsed={collapsed}>
            <Button
                variant="ghost"
                unstyled
                type="button"
                className={styles.mobileToggle}
                aria-expanded={mobileOpen}
                onClick={() => setMobileOpen(value => !value)}
            >
                <Menu size={19} aria-hidden />
                {" "}
                <span>{t("shell.nav.menu")}</span>
                <ChevronDown className={styles.chevron} size={17} aria-hidden />
            </Button>
            {isAdmin && (
                <div className={styles.items} data-open={mobileOpen}>
                    <div className={styles.primary}>
                        {link(home)}
                        <Button
                            variant="ghost"
                            unstyled
                            type="button"
                            className={styles.collapseToggle}
                            aria-expanded={!collapsed}
                            aria-label={t(collapsed ? "shell.nav.expand" : "shell.nav.collapse")}
                            title={t(collapsed ? "shell.nav.expand" : "shell.nav.collapse")}
                            onClick={() => changeCollapsed(!collapsed)}
                        >
                            {collapsed ? <PanelLeftOpen size={20} aria-hidden /> : <PanelLeftClose size={20} aria-hidden />}
                        </Button>
                    </div>
                    <div className={styles.section}>
                        <Typography type="body-sm" color="muted" className={styles.sectionLabel}>{t("shell.nav.management")}</Typography>
                        <div className={styles.group}>
                            {link(exam)}
                            {link(tracking)}
                            {link(students)}
                        </div>
                    </div>
                    <div className={styles.accountFooter}>
                        <div className={styles.account}>
                            <Avatar name={account.name ?? ""} email={account.email} photo={account.photo} eager />
                            <div className={styles.accountText}>
                                <strong>{account.name || account.email || t("shell.nav.admin")}</strong>
                                {account.name && account.email && <span>{account.email}</span>}
                            </div>
                        </div>
                        <AccountClient signOutAction={signOutAction} className={styles.signOut} />
                    </div>
                </div>
            )}
        </nav>
    );
}
