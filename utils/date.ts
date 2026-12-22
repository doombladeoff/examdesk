import { INTL_TAG, type Locale } from "@/i18n/config";

// UTC: одинаковый результат на сервере и в браузере (нет ошибки гидратации)
const dateTimeFormats = new Map<Locale, Intl.DateTimeFormat>();

export function formatDateTime(value: string | Date, locale: Locale) {
    let format = dateTimeFormats.get(locale);
    if (!format) {
        format = new Intl.DateTimeFormat(INTL_TAG[locale], {
            dateStyle: "medium",
            timeStyle: "short",
            timeZone: "UTC",
        });
        dateTimeFormats.set(locale, format);
    }
    return format.format(typeof value === "string" ? new Date(value) : value);
}

/** Приводит Firestore Timestamp, строку или число к Date. */
export function toDate(value: unknown): Date | null {
    if (!value) return null;

    if (typeof (value as { toDate?: unknown }).toDate === "function") {
        return (value as { toDate: () => Date }).toDate();
    }

    if (typeof value === "string" || typeof value === "number") {
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? null : date;
    }

    return null;
}

const relativeFormats = new Map<Locale, Intl.RelativeTimeFormat>();

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 365 * 24 * 3600],
    ["month", 30 * 24 * 3600],
    ["day", 24 * 3600],
    ["hour", 3600],
    ["minute", 60],
];

/** «вчера», «3 дня назад», «только что» (justNow: перевод «только что»). */
export function formatRelative(
    iso: string,
    locale: Locale,
    justNow: string,
    now = Date.now(),
) {
    let relative = relativeFormats.get(locale);
    if (!relative) {
        relative = new Intl.RelativeTimeFormat(INTL_TAG[locale], {
            numeric: "auto",
        });
        relativeFormats.set(locale, relative);
    }

    const seconds = Math.round((Date.parse(iso) - now) / 1000);
    const abs = Math.abs(seconds);

    for (const [unit, size] of UNITS) {
        if (abs >= size) return relative.format(Math.round(seconds / size), unit);
    }
    return justNow;
}

const localFormats = new Map<Locale, Intl.DateTimeFormat>();

/**
 * Дата и время с секундами в часовом поясе браузера. Только для данных, которые
 * показываются после загрузки в браузере (нет серверного рендера, значит нет
 * расхождения при гидратации).
 */
export function formatDateTimeLocal(value: string | Date, locale: Locale) {
    let format = localFormats.get(locale);
    if (!format) {
        format = new Intl.DateTimeFormat(INTL_TAG[locale], {
            dateStyle: "medium",
            timeStyle: "medium",
        });
        localFormats.set(locale, format);
    }
    return format.format(typeof value === "string" ? new Date(value) : value);
}
