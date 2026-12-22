/**
 * События потока /api/students/ticket-links: по одному на студента и этап.
 * Каждое событие это одна строка JSON (NDJSON).
 */
export type ClearLinkEvent =
    | { id: string; state: "running" }
    | { id: string; state: "done" }
    | { id: string; state: "error"; reason: "not_found" | "failed" };
