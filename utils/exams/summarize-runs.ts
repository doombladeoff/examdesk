import type { ExamRun } from "@/types/exam-run";

/** Итог по проведениям: сколько их, сколько студентов и времени в сумме. */
export function summarizeRuns(runs: readonly Pick<ExamRun, "startedAt" | "finishedAt" | "students">[]) {
    return runs.reduce((sum, { startedAt, finishedAt, students }) => ({
        count: sum.count + 1,
        students: sum.students + (students ?? 0),
        totalMs: sum.totalMs + (startedAt ? Math.max(0, Date.parse(finishedAt) - Date.parse(startedAt)) : 0),
    }), { count: 0, students: 0, totalMs: 0 });
}
