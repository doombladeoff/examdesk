import type { Answer } from "@/types/answer";

/** Одни и те же правила для формы экзамена и для серверных экшенов. */
export const MAX_EXAM_NAME = 120;
export const MAX_EXAM_STUDENTS = 5000;
export const MAX_EMAIL = 254;
const MAX_STUDENT_NAME = 200;

const EMAIL = /^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/;
const EXAM_ID = /^[a-zA-Z0-9_-]{1,128}$/;

export function normalizeEmail(value: unknown) {
    return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export function isExamId(value: unknown): value is string {
    return typeof value === "string" && EXAM_ID.test(value);
}

export type StudentRowError = { index: number; reason: "email" | "duplicate" | "ticket" | "name" };

/** Первая ошибка в списке студентов или null. Пустая почта допустима: её можно указать позже. */
export function findStudentRowError(rows: readonly Answer[]): StudentRowError | null {
    const seen = new Set<string>();
    for (const [index, row] of rows.entries()) {
        const email = normalizeEmail(row?.email);
        if (email && (email.length > MAX_EMAIL || !EMAIL.test(email))) return { index, reason: "email" };
        if (email && seen.has(email)) return { index, reason: "duplicate" };
        if (email) seen.add(email);

        const ticket = row?.ticketNumber ?? null;
        if (ticket !== null && (!Number.isSafeInteger(ticket) || ticket < 1)) return { index, reason: "ticket" };
        if (typeof row?.name === "string" && row.name.trim().length > MAX_STUDENT_NAME) return { index, reason: "name" };
    }
    return null;
}
