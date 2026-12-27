/** Сколько студентов без билета перечисляется по именам. */
const MAX_NAMES = 6;

export type StudentsSummary = {
    total: number;
    withoutTicket: number;
    /** Первые студенты без билета: имя, а если его нет, почта. */
    missing: string[];
    /** По алфавиту; студенты без группы последними, с пустым названием. */
    groups: { name: string; total: number }[];
};

type StudentData = { name?: unknown; email?: unknown; group?: unknown; ticketNumber?: unknown };

const text = (value: unknown) => typeof value === "string" ? value.trim() : "";

/** Сводка по списку студентов экзамена. Данные из базы, поэтому типы проверяются. */
export function summarizeStudents(students: readonly StudentData[]): StudentsSummary {
    const groups = new Map<string, number>();
    for (const student of students) {
        const name = text(student.group);
        groups.set(name, (groups.get(name) ?? 0) + 1);
    }
    const missing = students.filter(({ ticketNumber }) => typeof ticketNumber !== "number");
    return {
        total: students.length,
        withoutTicket: missing.length,
        missing: missing.slice(0, MAX_NAMES).map(({ name, email }) => text(name) || text(email)),
        groups: [...groups]
            .map(([name, total]) => ({ name, total }))
            .sort((a, b) => Number(!a.name) - Number(!b.name) || a.name.localeCompare(b.name, "uk", { numeric: true })),
    };
}
