/** Разрешаем только внутренние пути, чтобы не получить open redirect. */
export function safeNextPath(value: string | undefined, fallback = "/") {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return fallback;
  }
  return value;
}
