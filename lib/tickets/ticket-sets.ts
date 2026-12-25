import "server-only";
import { adminDb } from "@/lib/firebase/admin-db";
import { toDate } from "@/utils/date/date";

export const TICKET_SETS = "ticketSets";

/** Набор билетов: PDF по ссылке, в котором одна страница — один билет. */
export type TicketSet = {
    id: string;
    name: string;
    url: string;
    /** Сколько билетов в PDF. null: файл не удалось прочитать. */
    tickets: number | null;
};

/** Новые сверху. */
export async function listTicketSets(): Promise<TicketSet[]> {
    const snap = await adminDb().collection(TICKET_SETS).get();
    return snap.docs
        .map(doc => ({ doc, data: doc.data() }))
        .sort((a, b) => (toDate(b.data.createdAt)?.getTime() ?? 0) - (toDate(a.data.createdAt)?.getTime() ?? 0))
        .map(({ doc, data }) => ({
            id: doc.id,
            name: typeof data.name === "string" ? data.name : "",
            url: typeof data.url === "string" ? data.url : "",
            tickets: typeof data.tickets === "number" ? data.tickets : null,
        }));
}
