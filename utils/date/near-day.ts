import { INTL_TAG, type Locale } from "@/i18n/config";
import { shiftDays } from "./calendar";

/** «Сегодня», «Завтра» или «вт, 12 января». Даты в виде YYYY-MM-DD. */
export function formatNearDay(date: string, today: string, locale: Locale, words: { today: string; tomorrow: string }) {
    if (date === today) return words.today;
    if (date === shiftDays(today, 1)) return words.tomorrow;
    return new Intl.DateTimeFormat(INTL_TAG[locale], { day: "numeric", month: "long", weekday: "short", timeZone: "UTC" })
        .format(new Date(`${date}T00:00:00Z`));
}
