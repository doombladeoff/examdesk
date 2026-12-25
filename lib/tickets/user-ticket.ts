import "server-only";
import { cache } from "react";
import { adminDb } from "@/lib/firebase/admin-db";

export type UserTicket = {
    choice?: string;
    ticketNumber?: number | null;
    ticketUrl?: string;
};

// Один запрос на рендер, даже если вызвано из нескольких компонентов
export const getUserTicket = cache(
    async (uid: string, email?: string): Promise<UserTicket | null> => {
        try {
            const db = adminDb();
            let data = (await db.collection("users").doc(uid).get()).data();

            // Запасной вариант: загрузка из xlsx ищет документы по email
            if (!data && email) {
                const snap = await db
                    .collection("users")
                    .where("email", "==", email.toLowerCase())
                    .limit(1)
                    .get();
                data = snap.docs[0]?.data();
            }
            if (!data) return null;

            return {
                choice: typeof data.choice === "string" ? data.choice : undefined,
                ticketNumber:
                    typeof data.ticketNumber === "number" ? data.ticketNumber : null,
                // ПРЕДПОЛОЖЕНИЕ: ссылка хранится в поле ticketUrl. Поправьте под вашу схему
                ticketUrl:
                    typeof data.ticketUrl === "string" ? data.ticketUrl : undefined,
            };
        }
        catch (e) {
            console.error("[getUserTicket] failed:", e);
            return null;
        }
    },
);
