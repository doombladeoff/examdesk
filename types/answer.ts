export type Answer = {
    name: string;
    email: string;
    group: string;
    choice: string;
    ticketNumber: number | null;
};

export type Status = {
    state: "ok" | "missing" | "error" | "skipped";
    msg?: string;
};
