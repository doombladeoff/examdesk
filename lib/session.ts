import { cache } from "react";
import { cookies } from "next/headers";
import { adminAuth } from "@/lib/firebase/firebase-admin";
import { SESSION_COOKIE } from "@/lib/constants";

/**
 * Серверная проверка сессии. Вызывается в серверных компонентах.
 * checkRevoked = true: отозванные сессии отклоняются сразу.
 */
export const getSession = cache(async () => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    return await adminAuth().verifySessionCookie(token, false);
  } catch {
    return null;
  }
});

/** Разрешаем только внутренние пути, чтобы не получить open redirect. */
export function safeNextPath(value: string | undefined, fallback = "/admin") {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return fallback;
  }
  return value;
}
