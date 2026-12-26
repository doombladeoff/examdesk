"use server";

import { revalidatePath } from "next/cache";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin-db";
import { getVerifiedSession } from "@/lib/auth/session";
import { NOTES_COLLECTION } from "@/lib/students/student-notes";
import { isValidUrl } from "@/utils/url/url";
import { MAX_STUDENT_GROUP, MAX_STUDENT_NOTE, isDocId } from "@/utils/validation/exam-validation";

export type StudentActionResult =
    | { ok: true }
    | {
        ok: false;
        reason: "unauthorized" | "bad_request" | "not_found" | "email_mismatch";
    };

type Target = { uid: string; email: string };

/**
 * Находит студента по uid и сверяет email: если в документе другой email,
 * действие не выполняется (защита от ошибки в адресе).
 * Права администратора проверяются на каждый вызов: экшен можно дернуть по HTTP.
 */
async function resolveStudent(
    input: Target,
): Promise<
    | { ok: true; ref: FirebaseFirestore.DocumentReference; uid: string }
    | { ok: false; reason: Exclude<StudentActionResult, { ok: true }>["reason"] }
> {
    const session = await getVerifiedSession();
    if (!session?.isAdmin) return { ok: false, reason: "unauthorized" };

    const uid = String(input?.uid ?? "").trim();
    const email = String(input?.email ?? "")
        .trim()
        .toLowerCase();
    if (!uid || uid.includes("/")) return { ok: false, reason: "bad_request" };

    const ref = adminDb().collection("users").doc(uid);
    const snap = await ref.get();
    if (!snap.exists) return { ok: false, reason: "not_found" };

    const stored = String(snap.data()?.email ?? "")
        .trim()
        .toLowerCase();
    if (stored && stored !== email)
        return { ok: false, reason: "email_mismatch" };

    return { ok: true, ref, uid };
}

/** Сохраняет ссылку на билет студенту. */
export async function setStudentTicketUrl(
    input: Target & { url: string },
): Promise<StudentActionResult> {
    const url = String(input?.url ?? "").trim();
    if (!isValidUrl(url)) return { ok: false, reason: "bad_request" };

    const student = await resolveStudent(input);
    if (!student.ok) return student;

    await student.ref.update({ ticketUrl: url });

    // Обновляет страницу студента и сбрасывает клиентский кеш роутера
    revalidatePath(`/admin/students/${student.uid}`);
    return { ok: true };
}

/** Меняет группу в профиле студента. Пустая строка убирает её. */
export async function setStudentGroup(input: Target & { group: string }): Promise<StudentActionResult> {
    const group = typeof input?.group === "string" ? input.group.trim() : null;
    if (group === null || group.length > MAX_STUDENT_GROUP) return { ok: false, reason: "bad_request" };

    const student = await resolveStudent(input);
    if (!student.ok) return student;
    await student.ref.update({ group });
    revalidatePath(`/admin/students/${student.uid}`);
    revalidatePath("/admin/students");
    return { ok: true };
}

/** Сохраняет заметку о студенте. Пустая заметка удаляется. */
export async function saveStudentNote(input: { uid: string; text: string }): Promise<StudentActionResult> {
    const session = await getVerifiedSession();
    if (!session?.isAdmin) return { ok: false, reason: "unauthorized" };

    const uid = input?.uid;
    const text = typeof input?.text === "string" ? input.text.trim() : null;
    if (!isDocId(uid) || text === null || text.length > MAX_STUDENT_NOTE) return { ok: false, reason: "bad_request" };

    const db = adminDb();
    if (!(await db.collection("users").doc(uid).get()).exists) return { ok: false, reason: "not_found" };

    const ref = db.collection(NOTES_COLLECTION).doc(uid);
    if (text) await ref.set({ text, updatedAt: FieldValue.serverTimestamp(), updatedBy: session.name || session.email || "" });
    else await ref.delete();
    revalidatePath(`/admin/students/${uid}`);
    return { ok: true };
}

/** Удаляет только ссылку, сохраняя назначенный билет. */
export async function deleteStudentTicketUrl(input: Target): Promise<StudentActionResult> {
    const student = await resolveStudent(input);
    if (!student.ok) return student;
    await student.ref.update({ ticketUrl: FieldValue.delete() });
    revalidatePath(`/admin/students/${student.uid}`);
    revalidatePath("/admin/students");
    return { ok: true };
}

/** Снимает билет со студента: номер, выбор и ссылку. Имя и группа остаются. */
export async function deleteStudentTicket(
    input: Target,
): Promise<StudentActionResult> {
    const student = await resolveStudent(input);
    if (!student.ok) return student;

    await student.ref.update({
        choice: FieldValue.delete(),
        ticketNumber: FieldValue.delete(),
        ticketUrl: FieldValue.delete(),
    });

    revalidatePath(`/admin/students/${student.uid}`);
    return { ok: true };
}
