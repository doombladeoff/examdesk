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

/** Экзамен прошёл и сейчас не идёт. */
export const isFinished = (exam: PlannedExam, today: string) => !exam.active && isDone(exam, today);

/** Экзамены, которые ещё нужно провести или которые идут: только их и стоит проверять. */
export function pendingExams<T extends PlannedExam>(exams: readonly T[], today: string) {
    return exams.filter(exam => !isFinished(exam, today));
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
        .filter(exam => isFinished(exam, today))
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
    /** Только в день экзамена и позже: раньше билеты ещё и не должны быть розданы. */
    withoutTicket: number;
    repeated: number[];
};

/** Что в экзамене нужно исправить или null, если всё в порядке. */
export function findProblems(
    exam: PlannedExam & { uniqueTickets: boolean | null },
    students: readonly Row[],
    today: string,
): ExamProblems | null {
    const { date } = exam.schedule;
    const due = exam.active || (date !== null && date <= today);
    const problems: ExamProblems = {
        overdue: !exam.active && !exam.finishedAt && date !== null && date < today,
        noStudents: students.length === 0,
        withoutEmail: students.filter(student => !student.email.trim()).length,
        withoutTicket: due ? students.filter(student => student.ticketNumber === null).length : 0,
        repeated: findRepeats(students, exam.uniqueTickets === true).tickets,
    };
    const { overdue, noStudents, withoutEmail, withoutTicket, repeated } = problems;
    return overdue || noStudents || withoutEmail || withoutTicket || repeated.length ? problems : null;
}

/** Сначала то, что само не исправится. Нерозданные билеты последние: их раздают перед самым запуском. */
export function rankProblems<T extends { problems: ExamProblems }>(exams: readonly T[]) {
    const serious = ({ problems: { overdue, noStudents, withoutEmail, repeated } }: T) =>
        Number(overdue || noStudents || withoutEmail > 0 || repeated.length > 0);
    return [...exams].sort((a, b) => serious(b) - serious(a));
}
