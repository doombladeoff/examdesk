import { INTL_TAG, type Locale } from "@/i18n/config";

const dateTimeFormats = new Map<string, Intl.DateTimeFormat>();

/** Дата и время. Без timeZone берётся пояс среды: в браузере это пояс пользователя. */
export function formatDateTime(
    value: string | Date,
    locale: Locale,
    { seconds = false, timeOnly = false, timeZone }: { seconds?: boolean; timeOnly?: boolean; timeZone?: string } = {},
) {
    const key = `${locale}|${seconds}|${timeOnly}|${timeZone ?? ""}`;
    let format = dateTimeFormats.get(key);
    if (!format) {
        format = new Intl.DateTimeFormat(INTL_TAG[locale], {
            dateStyle: timeOnly ? undefined : "medium",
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

const unitFormats = new Map<string, Intl.NumberFormat>();

function formatUnit(value: number, unit: "hour" | "minute" | "second", locale: Locale) {
    const key = `${locale}|${unit}`;
    let format = unitFormats.get(key);
    if (!format) unitFormats.set(key, (format = new Intl.NumberFormat(INTL_TAG[locale], { style: "unit", unit, unitDisplay: "short" })));
    return format.format(value);
}

/** «15 с», «2 мин 15 с», «1 ч 5 мин». Меньше секунды считается секундой. */
export function formatDuration(ms: number, locale: Locale) {
    const total = Math.max(1, Math.round(ms / 1000));
    const [hours, minutes, seconds] = [Math.floor(total / 3600), Math.floor(total / 60) % 60, total % 60];
    const parts: [number, "hour" | "minute" | "second"][] = hours
        ? [[hours, "hour"], [minutes, "minute"]]
        : [[minutes, "minute"], [seconds, "second"]];
    return parts.filter(([value]) => value > 0).map(([value, unit]) => formatUnit(value, unit, locale)).join(" ");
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
