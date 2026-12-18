export type Student = {
  id: string;
  name: string;
  email: string;
  group: string;
  lastLoginAt: string | null; // ISO-строка: безопасно передавать на клиент
  ticketNumber?: number | null;
  ticketUrl?: string | null;
  choice?: string | null;
};

/** Поля, которые нужны списку. Остальное загружается на странице студента. */
export type StudentListItem = Pick<
  Student,
  "id" | "name" | "email" | "group" | "lastLoginAt"
>;
