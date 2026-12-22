"use server";

import { adminDb } from "@/lib/firebase/admin-db";
import { errorCode, runPool } from "@/lib/pool";
import { getVerifiedSession } from "@/lib/session";
import type { Answer, Status } from "@/types/answer";
import { getDriveFileId } from "@/lib/ticketPreview";
import { getExamStatus } from "@/lib/exam-status";

const CONCURRENCY = 5;
const MAX_CHUNK = 100;

/**
 * Экшены можно вызвать напрямую по HTTP, поэтому права проверяются на каждый
 * вызов (с проверкой отзыва сессии), а не только в proxy.ts.
 */
async function adminSession() {
    const session = await getVerifiedSession();
    return session?.isAdmin ? session : null;
}

/* ---------- Шаг 1: ответы из Excel → выбор и номер билета студентам ---------- */

export type WriteResult =
    | { ok: true; statuses: Status[] }
    | { ok: false; reason: "unauthorized" | "bad_request" };

export async function writeAnswersChunk(chunk: Answer[]): Promise<WriteResult> {
    if (!(await adminSession())) return { ok: false, reason: "unauthorized" };

    if (!Array.isArray(chunk) || chunk.length > MAX_CHUNK) {
        return { ok: false, reason: "bad_request" };
    }

    const db = adminDb();
    const { name: examName } = await getExamStatus();
    if (!examName.trim()) return { ok: false, reason: "bad_request" };
    const statuses: Status[] = new Array(chunk.length);

    await runPool(chunk, CONCURRENCY, async (rec, i) => {
        const email = String(rec?.email ?? "")
            .trim()
            .toLowerCase();
        const choice = String(rec?.choice ?? "");

        if (!email || !choice) {
            statuses[i] = { state: "skipped", msg: "missing_fields" };
            return;
        }

        try {
            const snap = await db.collection("users").where("email", "==", email).get();

            if (snap.empty) {
                statuses[i] = { state: "missing" };
                return;
            }

            const ticketNumber
                = typeof rec.ticketNumber === "number" ? rec.ticketNumber : null;
            const name = String(rec.name ?? "");
            const group = String(rec.group ?? "").trim();

            await Promise.all(
                snap.docs.map(d =>
                    d.ref.update({
                        choice,
                        ticketNumber,
                        examName,
                        // имя дописываем, только если в базе его ещё нет
                        ...(name && !d.data().name ? { name } : {}),
                        // пустую группу не пишем, чтобы не затереть существующую
                        ...(group ? { group } : {}),
                    })),
            );
            statuses[i] = { state: "ok" };
        }
        catch (err) {
            console.error("Ошибка записи для", email, err);
            statuses[i] = { state: "error", msg: errorCode(err) };
        }
    });

    return { ok: true, statuses };
}

/* ---------- Шаг 2: один PDF для билетов текущего экзамена ---------- */

export async function saveSharedTicketUrl(url: string): Promise<
    | { ok: true; count: number }
    | { ok: false; reason: "unauthorized" | "bad_request" | "no_exam" }
> {
    if (!(await adminSession())) return { ok: false, reason: "unauthorized" };
    if (typeof url !== "string" || !getDriveFileId(url)) {
        return { ok: false, reason: "bad_request" };
    }

    const { name } = await getExamStatus();
    if (!name.trim()) return { ok: false, reason: "no_exam" };

    const db = adminDb();
    const students = await db.collection("users").where("examName", "==", name).get();
    const assigned = students.docs.filter((doc) => {
        const number = doc.data().ticketNumber;
        return Number.isInteger(number) && number > 0;
    });

    // Firestore ограничивает размер одной записи batch.
    for (let i = 0; i < assigned.length; i += 400) {
        const batch = db.batch();
        for (const doc of assigned.slice(i, i + 400)) {
            batch.update(doc.ref, { ticketUrl: url.trim() });
        }
        await batch.commit();
    }
    return { ok: true, count: assigned.length };
}
