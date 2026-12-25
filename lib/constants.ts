export const SESSION_COOKIE = "__session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 5;

/** Просмотрщик ставит его сам, а при переходе по ссылке браузер не может: так PDF не открыть напрямую. */
export const TICKET_PREVIEW_HEADER = "x-ticket-preview";
