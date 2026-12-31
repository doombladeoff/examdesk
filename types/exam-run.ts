import type { ExamActivity } from "./exam-activity";
import type { ExamSchedule } from "./exam-schedule";

export type RunPerson = { uid: string; name: string; email: string };

/** Одно проведение экзамена. null: записано до появления истории. */
export type ExamRun = {
    id: string;
    name: string;
    startedAt: string | null;
    finishedAt: string;
    startedBy: RunPerson | null;
    finishedBy: RunPerson | null;
    students: number | null;
};

/** Студент в отчёте: как он был записан в списке и что успел сделать. */
export type RunStudent = ExamActivity & { name: string; group: string; ticketNumber: number | null };

/** Проведение со всем, что о нём сохранилось. null: этих данных уже нет. */
export type ExamRunReport = {
    run: ExamRun;
    examId: string | null;
    schedule: ExamSchedule | null;
    ticketUrl: string | null;
    students: RunStudent[] | null;
};
