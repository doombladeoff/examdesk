import { parseTicketLink } from "@/lib/tickets/ticket-link";
import type { Answer } from "@/types/answer";

/** Одни и те же правила для формы экзамена и для серверных экшенов. */
export const MAX_EXAM_NAME = 120;
export const MAX_EXAM_STUDENTS = 5000;
export const MAX_EMAIL = 254;
const MAX_STUDENT_NAME = 200;

const EMAIL = /^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/;
const MAX_LINK = 2048;
export const MAX_TICKET_SETS_DELETE = 1000;
/** Экзаменов из архива в одном запросе на возврат или удаление. */
export const MAX_ARCHIVE_ACTION = 1000;
/** Записей истории в одном запросе на удаление. Больший выбор форма отправляет частями. */
export const MAX_RUNS_DELETE = 60;
export const MAX_STUDENT_GROUP = 100;
export const MAX_STUDENT_NOTE = 2000;
/** Группа лежит в одном документе базы, а он не больше 1 МБ. */
export const MAX_GROUP_STUDENTS = 1000;
export const MAX_GROUPS_IMPORT = 50;
const DOC_ID = /^[a-zA-Z0-9_-]{1,128}$/;

/** Почта в нормальном виде: строчными и без пробелов. */
export function isEmail(email: string) {
    return email.length <= MAX_EMAIL && EMAIL.test(email);
}

export function normalizeEmail(value: unknown) {
    return typeof value === "string" ? value.trim().toLowerCase() : "";
}

/** Id документа, который создала база: годится для пути без экранирования. */
export function isDocId(value: unknown): value is string {
    return typeof value === "string" && DOC_ID.test(value);
}

export const isExamId = isDocId;

/** Название экзамена или набора билетов. */
export function isValidName(value: unknown) {
    return typeof value === "string" && value.trim().length > 0 && value.trim().length <= MAX_EXAM_NAME;
}

export function isTicketLink(value: unknown) {
    return typeof value === "string" && value.length <= MAX_LINK && parseTicketLink(value) !== null;
}

export type StudentRowError = { index: number; reason: "email" | "duplicate" | "ticket" | "name" };

/** Первая ошибка в списке студентов или null. Пустая почта допустима: её можно указать позже. */
export function findStudentRowError(rows: readonly Answer[]): StudentRowError | null {
    const seen = new Set<string>();
    for (const [index, row] of rows.entries()) {
        const email = normalizeEmail(row?.email);
        if (email && !isEmail(email)) return { index, reason: "email" };
        if (email && seen.has(email)) return { index, reason: "duplicate" };
        if (email) seen.add(email);

        const ticket = row?.ticketNumber ?? null;
        if (ticket !== null && (!Number.isSafeInteger(ticket) || ticket < 1)) return { index, reason: "ticket" };
        if (typeof row?.name === "string" && row.name.trim().length > MAX_STUDENT_NAME) return { index, reason: "name" };
    }
    return null;
}
