import { INTL_TAG, type Locale } from "@/i18n/config";
import type { ExamSchedule } from "@/types/exam-schedule";

export const EMPTY_SCHEDULE: ExamSchedule = { date: null, start: null, end: null };

const TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function isDate(value: unknown): value is string {
    if (typeof value !== "string" || !DATE.test(value)) return false;
    // 2027-02-30 превратилось бы в 2 марта
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

const isTime = (value: unknown): value is string => typeof value === "string" && TIME.test(value);

export type ScheduleError = "date" | "time" | "incomplete" | "order";

export function findScheduleError({ date, start, end }: ExamSchedule): ScheduleError | null {
    if (date !== null && !isDate(date)) return "date";
    if ([start, end].some(time => time !== null && !isTime(time))) return "time";
    if ((start === null) !== (end === null)) return "incomplete";
    if (start !== null && end !== null && end <= start) return "order";
    return null;
}

/** Данные из базы: испорченная часть считается не указанной. */
export function readSchedule(value: unknown): ExamSchedule {
    const { date, start, end } = (value ?? {}) as Record<string, unknown>;
    const range = isTime(start) && isTime(end) && start < end;
    return { date: isDate(date) ? date : null, start: range ? start : null, end: range ? end : null };
}

/** «12 января 2027 г., 10:00–12:00» или null, если ничего не указано. */
export function formatSchedule({ date, start, end }: ExamSchedule, locale: Locale) {
    const day = date && new Intl.DateTimeFormat(INTL_TAG[locale], { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
    return [day, start && end && `${start}–${end}`].filter(Boolean).join(", ") || null;
}
