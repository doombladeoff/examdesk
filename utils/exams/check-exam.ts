import type { Answer } from "@/types/answer";
import { findRepeats } from "@/utils/tickets/distribute-tickets";

/** Сколько студентов перечисляется по именам. */
const MAX_NAMES = 5;

export type Affected = { total: number; names: string[] };

export type ExamCheck = {
    students: number;
    /** Без почты студент не увидит экзамен. */
    withoutEmail: Affected;
    withoutTicket: Affected;
    /** Номера, которые достались нескольким студентам. */
    repeated: number[];
    /** external: ссылка не на Google Drive, проверить её сайт не может. */
    pdf: "ok" | "failed" | "external";
    pages: number | null;
    /** Номер билета больше, чем страниц в PDF. */
    beyondPages: Affected;
};

type Row = Pick<Answer, "name" | "email" | "group" | "ticketNumber">;

function affected(rows: Row[]): Affected {
    return { total: rows.length, names: rows.slice(0, MAX_NAMES).map(row => row.name.trim() || row.email) };
}

/** Что может помешать экзамену. unique: билеты не должны повторяться и между группами. */
export function checkExamData(students: Row[], { unique, pdf, pages }: { unique: boolean } & Pick<ExamCheck, "pdf" | "pages">): ExamCheck {
    return {
        students: students.length,
        withoutEmail: affected(students.filter(row => !row.email.trim())),
        withoutTicket: affected(students.filter(row => row.ticketNumber === null)),
        repeated: findRepeats(students, unique).tickets,
        pdf,
        pages,
        beyondPages: affected(students.filter(row => pages !== null && row.ticketNumber !== null && row.ticketNumber > pages)),
    };
}
