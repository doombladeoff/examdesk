/** Верхняя граница числа билетов: столько же принимает серверный экшен. */
export const MAX_TICKETS = 200;

/** Сколько ссылок уходит на сервер за один вызов (от этого зависит прогресс). */
export const CHUNK_SIZE = 20;

export const urlInputId = (n: number) => `ticket-url-${n}`;
