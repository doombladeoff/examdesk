import type { StudentActionResult } from "@/app/(pages)/admin/students/[id]/actions";
import type { MessageKey } from "@/i18n/types";

type Reason = Extract<StudentActionResult, { ok: false }>["reason"];

/** Ключи текстов ошибок серверных экшенов страницы студента (перевод: t(ключ)). */
export const ACTION_ERRORS: Record<Reason, MessageKey> = {
    unauthorized: "profile.errors.unauthorized",
    bad_request: "profile.errors.badRequest",
    not_found: "profile.errors.notFound",
    email_mismatch: "profile.errors.emailMismatch",
};
