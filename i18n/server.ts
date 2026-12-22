import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale, type Locale } from "./config";
import { en } from "./messages/en";
import { ru } from "./messages/ru";
import { uk } from "./messages/uk";
import { createTranslator } from "./translate";
import type { Messages } from "./types";

export const MESSAGES: Record<Locale, Messages> = { uk, ru, en };

/** Язык запроса из cookie. Один раз на рендер (cache). */
export const getLocale = cache(async (): Promise<Locale> => {
    const value = (await cookies()).get(LOCALE_COOKIE)?.value;
    return isLocale(value) ? value : DEFAULT_LOCALE;
});

/** Переводчик для серверных компонентов, generateMetadata и экшенов. */
export const getTranslator = cache(async () => {
    const locale = await getLocale();
    return createTranslator(locale, MESSAGES[locale]);
});
