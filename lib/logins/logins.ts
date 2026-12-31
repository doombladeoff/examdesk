import "server-only";
import { Timestamp } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin-db";
import type { Login } from "@/types/login";
import { toDate } from "@/utils/date/date";
import { isDocId } from "@/utils/validation/exam-validation";

/** Входы на сайт: один документ на человека. Отдельно от users, чтобы человек не мог изменить их сам. */
const LOGINS_COLLECTION = "userLogins";
/** Сколько последних входов хранится. Более старые стираются. */
const MAX_LOGINS = 10;

const loginsOf = (uid: string) => adminDb().collection(LOGINS_COLLECTION).doc(uid);

/** Запоминает вход. Ошибка только пишется в журнал: войти она не мешает. */
export async function recordLogin(uid: string, source: Omit<Login, "at">) {
    try {
        const ref = loginsOf(uid);
        await adminDb().runTransaction(async (tx) => {
            const items = (await tx.get(ref)).data()?.items;
            tx.set(ref, { items: [{ ...source, at: Timestamp.now() }, ...Array.isArray(items) ? items : []].slice(0, MAX_LOGINS) });
        });
    }
    catch (error) {
        console.error("Could not record the login", error);
    }
}

/** Последние входы, новые сверху. */
export async function listLogins(uid: string): Promise<Login[]> {
    if (!isDocId(uid)) return [];
    const items = (await loginsOf(uid).get()).data()?.items;
    if (!Array.isArray(items)) return [];
    const text = (value: unknown) => typeof value === "string" ? value : "";
    return items.flatMap((item) => {
        const at = toDate(item?.at)?.toISOString();
        return at ? [{ at, browser: text(item.browser), system: text(item.system), ip: text(item.ip), city: text(item.city), country: text(item.country) }] : [];
    });
}
