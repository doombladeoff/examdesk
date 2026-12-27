/** Дни календаря строками YYYY-MM-DD. Считаются в UTC: переход на летнее время их не сдвигает. */
const toIso = (date: Date) => date.toISOString().slice(0, 10);
const parse = (day: string) => new Date(`${day}T00:00:00Z`);

/** Сегодня по часам того, кто смотрит. */
export function today(now = new Date()) {
    return toIso(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
}

export function shiftDays(day: string, days: number) {
    const date = parse(day);
    date.setUTCDate(date.getUTCDate() + days);
    return toIso(date);
}

/** Тот же день другого месяца; 31-е становится последним днём короткого месяца. */
export function shiftMonths(day: string, months: number) {
    const date = parse(day);
    const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months + 1, 0)).getUTCDate();
    return toIso(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, Math.min(date.getUTCDate(), last))));
}

/** Шесть недель с понедельника, в которых есть весь месяц: высота календаря не меняется. */
export function monthGrid(day: string) {
    const first = `${day.slice(0, 7)}-01`;
    const start = shiftDays(first, -((parse(first).getUTCDay() + 6) % 7));
    return Array.from({ length: 42 }, (_, index) => shiftDays(start, index));
}

/** День по киевскому времени. Сервер живёт по UTC, а даты экзаменов записаны по местному времени. */
export function dayInKyiv(moment: string | Date) {
    // en-CA пишет дату как YYYY-MM-DD
    return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Kyiv", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(moment));
}

/** Время по киевскому времени в виде HH:MM. */
export function timeInKyiv(moment: string | Date) {
    return new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Kyiv", hour: "2-digit", minute: "2-digit" }).format(new Date(moment));
}
