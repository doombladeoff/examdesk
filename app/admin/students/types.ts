export type Student = {
  id: string;
  name: string;
  email: string;
  group: string;
  lastLoginAt: string | null; // ISO-строка: безопасно передавать на клиент
  ticketNumber?: number | null;
  ticketUrl?: string | null;
  choice?: string | null;
  fake?: boolean;
};
