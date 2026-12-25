export type StudentsSummary = {
    total: number;
    withoutTicket: number;
    /** Названия групп по алфавиту, без повторов. */
    groups: string[];
};

/** Сводка по списку студентов экзамена. Данные из базы, поэтому типы проверяются. */
export function summarizeStudents(students: { group?: unknown; ticketNumber?: unknown }[]): StudentsSummary {
    const groups = new Set(students.map(({ group }) => typeof group === "string" ? group.trim() : "").filter(Boolean));
    return {
        total: students.length,
        withoutTicket: students.filter(({ ticketNumber }) => typeof ticketNumber !== "number").length,
        groups: [...groups].sort((a, b) => a.localeCompare(b, "uk", { numeric: true })),
    };
}
