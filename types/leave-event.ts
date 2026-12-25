/**
 * Почему зафиксировано событие:
 * hidden   вкладка скрыта или окно свёрнуто,
 * blur     окно видно, но потеряло фокус (например, другое окно рядом),
 * external студент открыл билет в новой вкладке кнопкой в предпросмотре.
 */
export type LeaveReason = "hidden" | "blur" | "external";

export const LEAVE_REASONS: readonly LeaveReason[] = [
    "hidden",
    "blur",
    "external",
];

export function isLeaveReason(value: unknown): value is LeaveReason {
    return (LEAVE_REASONS as readonly unknown[]).includes(value);
}

/** Событие «студент покинул окно экзамена». */
export type LeaveEvent = {
    id: string;
    examId?: string;
    examName?: string;
    /** uid аккаунта Firebase Auth. */
    uid: string;
    /** Id документа студента в users: по нему открывается его страница. */
    studentId: string;
    name: string;
    email: string;
    ticketNumber: number | null;
    reason: LeaveReason;
    /** Время на сервере, ISO. */
    at: string;
    /** Когда вернулся. null: ещё не вернулся; undefined: запись сделана до того, как это стали сохранять. */
    returnedAt?: string | null;
};
