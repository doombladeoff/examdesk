"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { Avatar } from "@/components/ui/data/avatar";
import { AccountClient } from "@/components/layout/header/account-client";
import { HOME_ITEM, MANAGEMENT_ITEMS, isActiveItem } from "@/components/layout/dashboard-nav/nav-items";
import { LanguageSegments } from "@/components/layout/language-switch/language-segments";
import ThemeToggle from "@/components/layout/theme-toggle";
import { useScrollLock } from "@/components/ui/overlay/scroll-lock";
import { useI18n } from "@/i18n/client";
import styles from "./mobile-menu.module.css";

type Props = {
    isAdmin: boolean;
    account: { name?: string; email?: string; photo?: string };
    signOutAction: () => Promise<void>;
};

/**
 * Меню телефона: разделы администратора, язык, тема и выход.
 * Нативный <dialog>: фокус остаётся внутри, Escape закрывает, страница под ним неактивна.
 */
export function MobileMenu({ isAdmin, account, signOutAction }: Props) {
    const { t } = useI18n();
    const pathname = usePathname();
    // Меню открыто только на той странице, где его открыли: переход и «назад» его закрывают
    const [openedAt, setOpenedAt] = useState<string | null>(null);
    const open = openedAt === pathname;
    const ref = useRef<HTMLDialogElement>(null);
    const close = () => setOpenedAt(null);
    useScrollLock(open);

    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) return;
        if (open && !dialog.open) dialog.showModal();
        else if (!open && dialog.open) dialog.close();
    }, [open]);

    // На широком экране меню скрыто стилями; открытое окно оставило бы страницу неактивной
    useEffect(() => {
        const wide = window.matchMedia("(min-width: 48.01rem)");
        const onChange = () => {
            if (wide.matches) setOpenedAt(null);
        };
        wide.addEventListener("change", onChange);
        return () => wide.removeEventListener("change", onChange);
    }, []);

    return (
        <div className={styles.root}>
            <Button
                variant="ghost"
                unstyled
                type="button"
                className={styles.iconButton}
                aria-label={t("shell.nav.open")}
                aria-haspopup="dialog"
                aria-expanded={open}
                onClick={() => setOpenedAt(pathname)}
            >
                <Menu size={24} aria-hidden />
            </Button>

            <dialog
                ref={ref}
                className={styles.drawer}
                aria-label={t("shell.nav.menu")}
                onClose={(event) => {
                    // Внутри меню есть своё окно подтверждения выхода
                    if (event.target === event.currentTarget) close();
                }}
                onClick={(event) => {
                    if (event.target === event.currentTarget) close();
                }}
            >
                <div className={styles.sheet}>
                    <div className={styles.top}>
                        <Avatar name={account.name ?? ""} email={account.email} photo={account.photo} eager />
                        <div className={styles.accountText}>
                            <strong>{account.name || account.email || t("shell.nav.menu")}</strong>
                            {account.name && account.email && <span>{account.email}</span>}
                        </div>
                        <Button
                            variant="ghost"
                            unstyled
                            type="button"
                            className={styles.iconButton}
                            aria-label={t("common.close")}
                            onClick={close}
                        >
                            <X size={24} aria-hidden />
                        </Button>
                    </div>

                    {isAdmin && (
                        <nav className={styles.links} aria-label={t("shell.nav.aria")}>
                            {[HOME_ITEM, ...MANAGEMENT_ITEMS].map(({ href, label, icon: Icon }) => {
                                const active = isActiveItem(href, pathname);
                                return (
                                    <Link
                                        key={href}
                                        href={href}
                                        className={styles.row}
                                        data-active={active}
                                        aria-current={active ? "page" : undefined}
                                        onClick={close}
                                    >
                                        <Icon className={styles.rowIcon} size={22} aria-hidden />
                                        {t(label)}
                                    </Link>
                                );
                            })}
                        </nav>
                    )}

                    <div className={styles.settings}>
                        <div className={styles.setting}>
                            <span>{t("shell.lang.short")}</span>
                            <LanguageSegments />
                        </div>
                        <div className={styles.setting}>
                            <span>{t("shell.theme.short")}</span>
                            <ThemeToggle />
                        </div>
                    </div>

                    <div className={styles.footer}>
                        <AccountClient signOutAction={signOutAction} className={styles.signOut} />
                    </div>
                </div>
            </dialog>
        </div>
    );
}
