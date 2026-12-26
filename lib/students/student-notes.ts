import "server-only";
import { adminDb } from "@/lib/firebase/admin-db";
import { toDate } from "@/utils/date/date";

/** Заметки лежат отдельно от users: документ студента читают и его собственные страницы. */
export const NOTES_COLLECTION = "studentNotes";

export type StudentNote = { text: string; updatedAt: string | null; updatedBy: string };

/** Заметка преподавателей о студенте. Вызывать только после проверки прав администратора. */
export async function getStudentNote(uid: string): Promise<StudentNote> {
    const data = (await adminDb().collection(NOTES_COLLECTION).doc(uid).get()).data();
    return {
        text: typeof data?.text === "string" ? data.text : "",
        updatedAt: toDate(data?.updatedAt)?.toISOString() ?? null,
        updatedBy: typeof data?.updatedBy === "string" ? data.updatedBy : "",
    };
}
