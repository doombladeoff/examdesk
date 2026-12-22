"use client";

import { Button } from "@/components/ui/button";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { Check, ChevronDown, Languages } from "lucide-react";
import { setLocale } from "@/i18n/actions";
import { LOCALES, LOCALE_LABEL } from "@/i18n/config";
import { useI18n } from "@/i18n/client";
import styles from "./language-switch.module.css";

export function LanguageSwitch() {
    const { locale, t } = useI18n();
    const [open, setOpen] = useState(false);
    const [pending, startTransition] = useTransition();
    const root = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const menuId = useId();

    useEffect(() => {
        if (!open) return;
        root.current?.querySelector<HTMLButtonElement>("[aria-checked=\"true\"]")?.focus();
        const onPointerDown = (event: PointerEvent) => {
            if (!root.current?.contains(event.target as Node)) setOpen(false);
        };
        document.addEventListener("pointerdown", onPointerDown);
        return () => document.removeEventListener("pointerdown", onPointerDown);
    }, [open]);

    return (
        <div
            ref={root}
            className={styles.root}
            onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
            }}
            onKeyDown={(event) => {
                if (event.key === "Escape" && open) {
                    event.preventDefault();
                    setOpen(false);
                    trigger.current?.focus();
                }
                if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
                event.preventDefault();
                if (!open) {
                    setOpen(true);
                    return;
                }
                const items = Array.from(root.current?.querySelectorAll<HTMLButtonElement>("[role=\"menuitemradio\"]") ?? []);
                const index = items.indexOf(document.activeElement as HTMLButtonElement);
                const step = event.key === "ArrowDown" ? 1 : -1;
                items[(index + step + items.length) % items.length]?.focus();
            }}
        >
            <Button
                variant="ghost"
                unstyled
                ref={trigger}
                type="button"
                className={styles.trigger}
                aria-label={t("shell.lang.label")}
                aria-haspopup="menu"
                aria-expanded={open}
                aria-controls={open ? menuId : undefined}
                disabled={pending}
                onClick={() => setOpen(!open)}
            >
                <Languages className={styles.icon} aria-hidden />
                {LOCALE_LABEL[locale].short}
                <ChevronDown className={styles.chevron} aria-hidden />
            </Button>
            {open && (
                <div id={menuId} className={styles.menu} role="menu" aria-label={t("shell.lang.label")}>
                    {LOCALES.map(code => (
                        <Button
                            variant="ghost"
                            unstyled
                            key={code}
                            type="button"
                            role="menuitemradio"
                            aria-checked={locale === code}
                            className={styles.option}
                            lang={code}
                            onClick={() => {
                                setOpen(false);
                                trigger.current?.focus();
                                if (code !== locale) startTransition(() => setLocale(code));
                            }}
                        >
                            <span>{LOCALE_LABEL[code].name}</span>
                            {locale === code && <Check size={16} aria-hidden />}
                        </Button>
                    ))}
                </div>
            )}
        </div>
    );
}
