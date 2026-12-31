import type { Grade } from "@/types/grade";

export const MAX_GRADE = 100;

export function isGradeValue(value: unknown): value is number {
    return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= MAX_GRADE;
}

/** Текст из поля. null: пусто, то есть оценки нет. undefined: это не оценка. */
export function parseGrade(text: string): number | null | undefined {
    const trimmed = text.trim();
    if (!trimmed) return null;
    const value = /^\d{1,3}$/.test(trimmed) ? Number(trimmed) : NaN;
    return isGradeValue(value) ? value : undefined;
}

export type GradesSummary = { graded: number; hidden: number; average: number | null };

/** Итоги по студентам списка. hidden: оценка есть, но студент её не видит. */
export function summarizeGrades(grades: readonly (Grade | undefined)[]): GradesSummary {
    const graded = grades.filter((grade): grade is Grade & { value: number } => typeof grade?.value === "number");
    return {
        graded: graded.length,
        hidden: graded.filter(grade => !grade.published).length,
        average: graded.length ? graded.reduce((sum, grade) => sum + grade.value, 0) / graded.length : null,
    };
}
