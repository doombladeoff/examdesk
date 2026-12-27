import type { Answer } from "@/types/answer";

type Row = Pick<Answer, "group" | "ticketNumber">;

export type Distribution<T extends Row> =
    | { ok: true; students: T[]; assigned: number }
        /** Билетов не хватает: в этой группе пришлось бы повторить номер. */
    | { ok: false; group: string; students: number; tickets: number };

/** «кн-21» и «КН-21 » это одна группа. Студенты без группы тоже считаются одной группой. */
function groupKey(row: Row) {
    return row.group.replace(/\s+/g, " ").trim().toLowerCase();
}

/** Есть ли в списке разные группы. */
export function hasSeveralGroups(students: readonly Row[]) {
    return new Set(students.map(groupKey)).size > 1;
}

function secureRandomInt(max: number) {
    return crypto.getRandomValues(new Uint32Array(1))[0] % max;
}

/**
 * Раздаёт билеты 1…tickets случайно, без повторов внутри группы.
 * together: без повторов во всём списке, а не только внутри группы.
 * keep: уже назначенные номера остаются, раздаются только недостающие.
 */
export function distributeTickets<T extends Row>(
    students: readonly T[],
    tickets: number,
    { keep = false, together = false, randomInt = secureRandomInt }: { keep?: boolean; together?: boolean; randomInt?: (max: number) => number } = {},
): Distribution<T> {
    const groups = new Map<string, number[]>();
    for (const [index, student] of students.entries()) {
        const key = together ? "" : groupKey(student);
        const rows = groups.get(key);
        if (rows) rows.push(index);
        else groups.set(key, [index]);
    }

    const result = [...students];
    let assigned = 0;
    for (const rows of groups.values()) {
        const taken = new Set(keep ? rows.map(i => students[i].ticketNumber) : []);
        const waiting = keep ? rows.filter(i => students[i].ticketNumber === null) : rows;
        const free = Array.from({ length: tickets }, (_, i) => i + 1).filter(n => !taken.has(n));
        if (waiting.length > free.length) {
            return { ok: false, group: students[rows[0]].group.trim(), students: waiting.length, tickets: free.length };
        }
        for (const [i, row] of waiting.entries()) {
            // Перемешивание Фишера — Йетса, но только на нужное число номеров
            const pick = i + randomInt(free.length - i);
            [free[i], free[pick]] = [free[pick], free[i]];
            result[row] = { ...students[row], ticketNumber: free[i] };
        }
        assigned += waiting.length;
    }
    return { ok: true, students: result, assigned };
}

/** Повторы билетов в одной группе (together: во всём списке): строки списка и сами номера по возрастанию. */
export function findRepeats(students: readonly Row[], together = false): { rows: ReadonlySet<number>; tickets: number[] } {
    const byTicket = new Map<string, number[]>();
    for (const [index, student] of students.entries()) {
        if (student.ticketNumber === null) continue;
        const key = together ? String(student.ticketNumber) : `${student.ticketNumber}/${groupKey(student)}`;
        const rows = byTicket.get(key);
        if (rows) rows.push(index);
        else byTicket.set(key, [index]);
    }
    const rows = [...byTicket.values()].filter(same => same.length > 1).flat();
    return { rows: new Set(rows), tickets: [...new Set(rows.map(row => students[row].ticketNumber!))].sort((a, b) => a - b) };
}

/** Есть ли в одной группе (together: во всём списке) два одинаковых билета (например, так было в файле). */
export function findRepeatedTicket(students: readonly Row[], together = false): { group: string; ticketNumber: number } | null {
    const seen = new Set<string>();
    for (const student of students) {
        if (student.ticketNumber === null) continue;
        const key = together ? String(student.ticketNumber) : `${student.ticketNumber}/${groupKey(student)}`;
        if (seen.has(key)) return { group: student.group.trim(), ticketNumber: student.ticketNumber };
        seen.add(key);
    }
    return null;
}
