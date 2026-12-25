"use server";

import { FieldValue } from "firebase-admin/firestore";
import { revalidatePath } from "next/cache";
import { countTickets } from "@/lib/actions/exams";
import { assertAdmin } from "@/lib/auth/guards";
import { adminDb } from "@/lib/firebase/admin-db";
import { writeInBatches } from "@/lib/firebase/batch";
import { TICKET_SETS } from "@/lib/tickets/ticket-sets";
import { MAX_TICKET_SETS_DELETE, isDocId, isTicketLink, isValidName } from "@/utils/validation/exam-validation";

function refresh() {
    revalidatePath("/admin/ticket-sets");
    revalidatePath("/exam/create");
    revalidatePath("/exam/[id]/edit", "page");
}

/** Создаёт набор (id = null) или меняет название и ссылку. Билеты пересчитываются каждый раз. */
export async function saveTicketSet(id: string | null, name: string, url: string) {
    await assertAdmin();
    if ((id !== null && !isDocId(id)) || !isValidName(name) || !isTicketLink(url)) throw new Error("Invalid request");

    const data = { name: name.trim(), url: url.trim(), tickets: await countTickets(url), updatedAt: FieldValue.serverTimestamp() };
    const collection = adminDb().collection(TICKET_SETS);
    // update, а не set: набор, удалённый в другой вкладке, не должен появиться снова
    if (id) await collection.doc(id).update(data);
    else await collection.add({ ...data, createdAt: FieldValue.serverTimestamp() });
    refresh();
}

/** Удаляет наборы. Экзамены хранят свою копию ссылки, поэтому продолжают работать. */
export async function deleteTicketSets(ids: string[]) {
    await assertAdmin();
    if (!Array.isArray(ids) || !ids.length || ids.length > MAX_TICKET_SETS_DELETE || !ids.every(isDocId)) throw new Error("Invalid request");
    const db = adminDb();
    await writeInBatches(db, [...new Set(ids)], (batch, id) => batch.delete(db.collection(TICKET_SETS).doc(id)));
    refresh();
}
