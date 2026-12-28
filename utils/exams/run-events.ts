import type { ExamRun, RunStudent } from "@/types/exam-run";

export type RunEvent = {
    type: "start" | "enter" | "open" | "finish";
    at: string;
    /** Студент или преподаватель. null: неизвестно, кто это сделал. */
    name: string | null;
};

const ORDER: Record<RunEvent["type"], number> = { start: 0, enter: 1, open: 2, finish: 3 };

/** Ход экзамена по порядку: запуск, входы, открытые билеты, завершение. */
export function listRunEvents({ startedAt, finishedAt, startedBy, finishedBy }: ExamRun, students: readonly RunStudent[]): RunEvent[] {
    const events: RunEvent[] = [{ type: "finish", at: finishedAt, name: finishedBy && (finishedBy.name || finishedBy.email) }];
    if (startedAt) events.push({ type: "start", at: startedAt, name: startedBy && (startedBy.name || startedBy.email) });
    for (const { name, email, enteredAt, openedAt } of students) {
        if (enteredAt) events.push({ type: "enter", at: enteredAt, name: name || email });
        if (openedAt) events.push({ type: "open", at: openedAt, name: name || email });
    }
    return events.sort((a, b) => a.at.localeCompare(b.at) || ORDER[a.type] - ORDER[b.type]);
}
