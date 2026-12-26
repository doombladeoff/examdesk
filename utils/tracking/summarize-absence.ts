import type { LeaveEvent } from "@/types/leave-event";

export type AbsenceSummary = {
    /** Сколько раз студент покидал окно. */
    count: number;
    /** Сколько всего отсутствовал, мс. Уходы без времени возвращения не учитываются. */
    totalMs: number;
};

export const NO_ABSENCE: AbsenceSummary = { count: 0, totalMs: 0 };

/** Итог по уходам из окна: общий и отдельно по каждому экзамену. */
export function summarizeAbsence(events: readonly Pick<LeaveEvent, "examId" | "at" | "returnedAt">[]) {
    const total = { ...NO_ABSENCE };
    const byExam = new Map<string, AbsenceSummary>();

    for (const { examId, at, returnedAt } of events) {
        const ms = returnedAt ? Math.max(0, Date.parse(returnedAt) - Date.parse(at)) : 0;
        total.count += 1;
        total.totalMs += ms;
        if (!examId) continue;
        const exam = byExam.get(examId) ?? NO_ABSENCE;
        byExam.set(examId, { count: exam.count + 1, totalMs: exam.totalMs + ms });
    }
    return { total, byExam };
}
