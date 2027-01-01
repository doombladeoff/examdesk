import "server-only";
import { adminDb } from "@/lib/firebase/admin-db";
import { TEACHER_ROLE } from "@/lib/teachers/role";
import type { TrustedEmail } from "@/types/trusted-email";
import { domainOf, isDomain } from "@/utils/access/trusted-address";
import { toDate } from "@/utils/date/date";
import { isEmail, normalizeEmail } from "@/utils/validation/exam-validation";

/** Кому преподаватели разрешили вход с другой почтой. Ключ документа: сама почта или домен, «@khnu.ua». */
export const TRUSTED_EMAILS = "trustedEmails";

/** Разрешена ли сама почта или её домен. Поддомены отдельно: «@khnu.ua» не пускает «@student.khnu.ua». */
export async function isTrustedEmail(address: unknown): Promise<boolean> {
    const email = normalizeEmail(address);
    if (!isEmail(email)) return false;
    const trusted = adminDb().collection(TRUSTED_EMAILS);
    const found = await adminDb().getAll(trusted.doc(email), trusted.doc(domainOf(email)));
    return found.some(doc => doc.exists);
}

/** Firestore принимает в одном запросе не больше 30 значений. */
const IN_LIMIT = 30;

/** Кто из этих людей уже входил на сайт. */
async function findPeople(emails: string[]) {
    const parts = Array.from({ length: Math.ceil(emails.length / IN_LIMIT) }, (_, i) => emails.slice(i * IN_LIMIT, (i + 1) * IN_LIMIT));
    const found = await Promise.all(parts.map(part => adminDb().collection("users").where("email", "in", part).select("email", "name", "role").get()));
    return new Map(found.flatMap(({ docs }) => docs.map((doc) => {
        const { email, name, role } = doc.data();
        return [normalizeEmail(email), { id: doc.id, name: typeof name === "string" ? name : "", isTeacher: role === TEACHER_ROLE }] as const;
    })));
}

/** Список по алфавиту, домены первыми. */
export async function listTrustedEmails(): Promise<TrustedEmail[]> {
    const { docs } = await adminDb().collection(TRUSTED_EMAILS).get();
    const people = await findPeople(docs.map(doc => doc.id).filter(id => !isDomain(id)));
    return docs.map((doc) => {
        const { addedAt, addedBy } = doc.data();
        return {
            address: doc.id,
            addedAt: toDate(addedAt)?.toISOString() ?? null,
            addedBy: addedBy?.name || addedBy?.email || "",
            person: people.get(doc.id) ?? null,
        };
    }).sort((a, b) => Number(isDomain(b.address)) - Number(isDomain(a.address)) || a.address.localeCompare(b.address));
}
