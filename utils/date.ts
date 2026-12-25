import { INTL_TAG, type Locale } from "@/i18n/config";

const dateTimeFormats = new Map<string, Intl.DateTimeFormat>();

/** Дата и время. Без timeZone берётся пояс среды: в браузере это пояс пользователя. */
export function formatDateTime(
    value: string | Date,
    locale: Locale,
    { seconds = false, timeZone }: { seconds?: boolean; timeZone?: string } = {},
) {
    const key = `${locale}|${seconds}|${timeZone ?? ""}`;
    let format = dateTimeFormats.get(key);
    if (!format) {
        format = new Intl.DateTimeFormat(INTL_TAG[locale], {
            dateStyle: "medium",
            timeStyle: seconds ? "medium" : "short",
            timeZone,
        });
        dateTimeFormats.set(key, format);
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
