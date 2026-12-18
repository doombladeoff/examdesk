import type { StudentActionResult } from "@/app/(pages)/admin/students/[id]/actions";

type Reason = Extract<StudentActionResult, { ok: false }>["reason"];

/** Тексты ошибок серверных экшенов страницы студента. */
export const ACTION_ERRORS: Record<Reason, string> = {
  unauthorized: "Нет прав администратора или сессия истекла.",
  bad_request: "Некорректные данные. Проверьте ссылку.",
  not_found: "Студент с таким uid не найден.",
  email_mismatch: "Email не совпадает с email студента в базе.",
};
