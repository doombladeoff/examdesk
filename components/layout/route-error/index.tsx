"use client";

import { useEffect } from "react";
import { Alert } from "@/components/ui/alert";

const MESSAGES: Record<string, { title: string; text: string }> = {
  forbidden: {
    title: "Нет доступа к админ-панели",
    text: "У вашего аккаунта нет прав администратора.",
  },
};

/**
 * Показывает ошибку из ?error=… прямо на странице и убирает параметр
 * из адреса: после обновления сообщение не появится снова,
 * а в строке остаётся чистый «/».
 */
export function RouteError({ code }: { code?: string }) {
  const message = code ? MESSAGES[code] : undefined;

  useEffect(() => {
    if (!message) return;

    const url = new URL(window.location.href);
    if (!url.searchParams.has("error")) return;

    url.searchParams.delete("error");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
  }, [message]);

  if (!message) return null;

  return <Alert title={message.title}>{message.text}</Alert>;
}
