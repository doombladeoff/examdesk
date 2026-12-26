export type Student = {
    id: string;
    name: string;
    email: string;
    group: string;
    lastLoginAt: string | null; // ISO-строка: безопасно передавать на клиент
    /** Первый вход в систему. Пишется при первом входе. */
    createdAt?: string | null;
    /** Фото из аккаунта Google. */
    photo?: string | null;
    ticketNumber?: number | null;
    ticketUrl?: string | null;
    choice?: string | null;
    examName?: string | null;
    /** Преподаватель: в списке студентов его нет, у него своя страница. */
    isTeacher?: boolean;
};

/** Поля, которые нужны списку. Остальное загружается на странице студента. */
export type StudentListItem = Pick<
    Student,
  "id" | "name" | "email" | "group" | "lastLoginAt"
> & {
    ticketNumber: number | null;
    /** Сама ссылка в список не передаётся: нужно только знать, есть ли она. */
    hasTicketUrl: boolean;
};
