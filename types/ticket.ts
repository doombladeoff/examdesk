export type TicketTask = { n: number; url: string };

export type TicketStatus = {
    state: "ok" | "missing" | "error";
    count?: number;
    msg?: string;
};

export type TicketsResult =
    | { ok: true; statuses: Record<number, TicketStatus> }
    | { ok: false; reason: "unauthorized" | "bad_request" };
