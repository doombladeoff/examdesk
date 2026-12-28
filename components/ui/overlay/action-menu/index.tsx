"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Ellipsis, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { useFloatingPanel } from "@/components/ui/overlay/floating-panel";
import styles from "./action-menu.module.css";

export type MenuAction = { icon: LucideIcon; label: string } & ({ href: string } | { onSelect: () => void });

type Props = {
    /** Название меню: подсказка у кнопки. */
    label: string;
    /** К чему относятся действия: добавляется к подписи для скринридера. */
    subject: string;
    items: MenuAction[];
    disabled?: boolean;
};

/** Кнопка «…» со списком действий. */
export function ActionMenu({ label, subject, items, disabled }: Props) {
    const [open, setOpen] = useState(false);
    const id = useId();
    const trigger = useRef<HTMLButtonElement>(null);
    const menu = useRef<HTMLDivElement>(null);
    const name = `${label}: ${subject}`;
    useFloatingPanel({ open, onClose: () => setOpen(false), anchor: trigger, panel: menu, align: "end" });

    const options = () => Array.from(menu.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? []);
    useEffect(() => {
        if (open) options()[0]?.focus({ preventScroll: true });
    }, [open]);

    // Фокус возвращается на кнопку: туда же его вернёт и окно, которое откроет действие
    const close = () => {
        setOpen(false);
        trigger.current?.focus({ preventScroll: true });
    };
    const onKeyDown = (event: KeyboardEvent) => {
        const all = options();
        const index = all.indexOf(document.activeElement as HTMLElement);
        const next = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: -1 }[event.key];
        if (next !== undefined) {
            event.preventDefault();
            all[(next + all.length) % all.length]?.focus();
        }
        else if (event.key === "Escape" || event.key === "Tab") close();
    };

    return (
        <>
            <Button
                ref={trigger}
                variant="ghost"
                isIconOnly
                className={styles.trigger}
                disabled={disabled}
                aria-label={name}
                title={label}
                aria-haspopup="menu"
                aria-expanded={open}
                aria-controls={id}
                onClick={() => setOpen(!open)}
            >
                <Ellipsis size={20} aria-hidden />
            </Button>
            <div ref={menu} id={id} popover="manual" role="menu" aria-label={name} className={styles.menu} onKeyDown={onKeyDown}>
                {items.map((item) => {
                    const content = (
                        <>
                            <item.icon size={16} aria-hidden />
                            {item.label}
                        </>
                    );
                    return "href" in item
                        ? (
                                <Link key={item.label} href={item.href} prefetch={false} role="menuitem" tabIndex={-1} className={styles.item} onClick={() => setOpen(false)}>
                                    {content}
                                </Link>
                            )
                        : (
                                <Button
                                    key={item.label}
                                    unstyled
                                    role="menuitem"
                                    tabIndex={-1}
                                    className={styles.item}
                                    onClick={() => {
                                        close();
                                        item.onSelect();
                                    }}
                                >
                                    {content}
                                </Button>
                            );
                })}
            </div>
        </>
    );
}
