"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { Locale } from "./config";
import { createTranslator, type Translator } from "./translate";
import type { PartialMessages } from "./types";

type Value = { locale: Locale; messages: PartialMessages };

const I18nContext = createContext<Value | null>(null);

/**
 * Дочерние провайдеры дополняют родительский: корневой даёт общие разделы,
 * страница добавляет свои. Так в браузер уходят только нужные тексты.
 */
export function I18nProvider({
    locale,
    messages,
    children,
}: {
    locale: Locale;
    messages: PartialMessages;
    children: ReactNode;
}) {
    const parent = useContext(I18nContext);
    const value = useMemo<Value>(
        () => ({
            locale,
            messages: parent ? { ...parent.messages, ...messages } : messages,
        }),
        [locale, messages, parent],
    );

    return <I18nContext value={value}>{children}</I18nContext>;
}

/** Переводчик для клиентских компонентов: const { t, plural, locale } = useI18n(). */
export function useI18n(): Translator {
    const ctx = useContext(I18nContext);
    if (!ctx) throw new Error("useI18n вызван вне I18nProvider");

    const { locale, messages } = ctx;
    return useMemo(() => createTranslator(locale, messages), [locale, messages]);
}
