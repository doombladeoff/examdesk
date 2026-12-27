import type { ExamSchedule } from "@/types/exam-schedule";
import { dayInKyiv } from "@/utils/date/calendar";
import { findRepeats } from "@/utils/tickets/distribute-tickets";

type PlannedExam = { active: boolean; finishedAt: string | null; schedule: ExamSchedule };
type Row = { email: string; group: string; ticketNumber: number | null };

/** Экзамен прошёл. Назначенный на будущий день после прошлого проведения снова ждёт запуска. */
function isDone({ finishedAt, schedule: { date } }: PlannedExam, today: string) {
    return finishedAt !== null && (!date || date < today || dayInKyiv(finishedAt) >= date);
}

/** Экзамены, которые ещё нужно провести или которые идут: только их и стоит проверять. */
export function pendingExams<T extends PlannedExam>(exams: readonly T[], today: string) {
    return exams.filter(exam => exam.active || !isDone(exam, today));
}

/** Назначенные на сегодня и позже, ближайшие первыми. В тот же день сначала те, у кого указано время. */
export function upcomingExams<T extends PlannedExam>(exams: readonly T[], today: string) {
    const order = ({ schedule: { date, start } }: T) => `${date} ${start ?? "99"}`;
    return pendingExams(exams, today)
        .filter(({ active, schedule: { date } }) => !active && date !== null && date >= today)
        .sort((a, b) => order(a).localeCompare(order(b)));
}

export type ExamProblems = {
    /** Дата прошла, а экзамен так и не проводили. */
    overdue: boolean;
    noStudents: boolean;
    withoutEmail: number;
    withoutTicket: number;
    repeated: number[];
};

/** Что в экзамене нужно исправить или null, если всё в порядке. */
export function findProblems(
    exam: PlannedExam & { uniqueTickets: boolean | null },
    students: readonly Row[],
    today: string,
): ExamProblems | null {
    const problems: ExamProblems = {
        overdue: !exam.active && !exam.finishedAt && exam.schedule.date !== null && exam.schedule.date < today,
        noStudents: students.length === 0,
        withoutEmail: students.filter(student => !student.email.trim()).length,
        withoutTicket: students.filter(student => student.ticketNumber === null).length,
        repeated: findRepeats(students, exam.uniqueTickets === true).tickets,
    };
    const { overdue, noStudents, withoutEmail, withoutTicket, repeated } = problems;
    return overdue || noStudents || withoutEmail || withoutTicket || repeated.length ? problems : null;
}
