export const LOCALES = ["uk", "ru", "en"] as const;
export type Locale = (typeof LOCALES)[number];

/** Язык по умолчанию: если cookie нет или в ней неизвестное значение. */
export const DEFAULT_LOCALE: Locale = "uk";

export const LOCALE_COOKIE = "lang";
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // год

/** Подпись в переключателе (коротко) и полное название языка. */
export const LOCALE_LABEL: Record<Locale, { short: string; name: string }> = {
    uk: { short: "УКР", name: "Українська" },
    ru: { short: "РУС", name: "Русский" },
    en: { short: "ENG", name: "English" },
};

/** Тег для Intl: даты и относительное время. en-GB: день перед месяцем и 24-часовое время, как принято в Украине. */
export const INTL_TAG: Record<Locale, string> = {
    uk: "uk-UA",
    ru: "ru-RU",
    en: "en-GB",
};

export function isLocale(value: unknown): value is Locale {
    return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}
