"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/actions/button";
import { setLocale } from "@/i18n/actions";
import { useI18n } from "@/i18n/client";
import { LOCALES, LOCALE_LABEL } from "@/i18n/config";
import styles from "./language-segments.module.css";

/** Все языки в ряд: в меню на телефоне выбор без второго выпадающего списка. */
export function LanguageSegments() {
    const { locale, t } = useI18n();
    const [pending, startTransition] = useTransition();

    return (
        <div className={styles.segments} role="group" aria-label={t("shell.lang.label")} aria-busy={pending}>
            {LOCALES.map(code => (
                <Button
                    variant="ghost"
                    unstyled
                    key={code}
                    type="button"
                    lang={code}
                    className={styles.segment}
                    aria-label={LOCALE_LABEL[code].name}
                    aria-pressed={locale === code}
                    disabled={pending}
                    onClick={() => {
                        if (code !== locale) startTransition(() => setLocale(code));
                    }}
                >
                    {LOCALE_LABEL[code].short}
                </Button>
            ))}
        </div>
    );
}
