"use server";

import { Timestamp } from "firebase-admin/firestore";
import { assertAdmin } from "@/lib/auth/guards";
import { adminDb } from "@/lib/firebase/admin-db";
import { deleteByQuery } from "@/lib/firebase/batch";
import { LEAVE_COLLECTION } from "@/lib/tracking/leave-events";

/** Очищает журнал и возвращает границу: события новее неё остались в базе. */
export async function clearLeaveEvents() {
    await assertAdmin();
    const cutoff = Timestamp.now();
    const db = adminDb();
    await deleteByQuery(db, db.collection(LEAVE_COLLECTION).where("at", "<=", cutoff));
    return cutoff.toDate().toISOString();
}
