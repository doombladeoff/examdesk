import type { ExamSchedule } from "@/types/exam-schedule";
import { dayInKyiv, timeInKyiv } from "@/utils/date/calendar";
import { findRepeats } from "@/utils/tickets/distribute-tickets";

type PlannedExam = { active: boolean; finishedAt: string | null; schedule: ExamSchedule };
type Row = { email: string; group: string; ticketNumber: number | null };

/** Экзамен прошёл. Если его завершили раньше назначенного начала, он снова ждёт запуска. */
function isDone({ finishedAt, schedule: { date, start } }: PlannedExam, today: string) {
    if (finishedAt === null) return false;
    if (!date || date < today) return true;
    const day = dayInKyiv(finishedAt);
    return day > date || (day === date && (!start || timeInKyiv(finishedAt) >= start));
}

/** Экзамены, которые ещё нужно провести или которые идут: только их и стоит проверять. */
export function pendingExams<T extends PlannedExam>(exams: readonly T[], today: string) {
    return exams.filter(exam => exam.active || !isDone(exam, today));
}

/** Порядок по назначенному времени. В тот же день сначала те, у кого указано время, без даты последние. */
function bySchedule({ schedule: a }: PlannedExam, { schedule: b }: PlannedExam) {
    const order = ({ date, start }: ExamSchedule) => `${date ?? "9999"} ${start ?? "99"}`;
    return order(a).localeCompare(order(b));
}

/** Непроведённые экзамены для списка: сначала те, что идут, потом по дате. */
export function currentExams<T extends PlannedExam>(exams: readonly T[], today: string) {
    return pendingExams(exams, today).sort((a, b) => Number(b.active) - Number(a.active) || bySchedule(a, b));
}

/** Проведённые экзамены, последние первыми. Вместе с currentExams дают весь список без повторов. */
export function finishedExams<T extends PlannedExam>(exams: readonly T[], today: string) {
    return exams
        .filter(exam => !exam.active && isDone(exam, today))
        .sort((a, b) => b.finishedAt!.localeCompare(a.finishedAt!));
}

/** Назначенные на сегодня и позже, ближайшие первыми. В тот же день сначала те, у кого указано время. */
export function upcomingExams<T extends PlannedExam>(exams: readonly T[], today: string) {
    return pendingExams(exams, today)
        .filter(({ active, schedule: { date } }) => !active && date !== null && date >= today)
        .sort(bySchedule);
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
