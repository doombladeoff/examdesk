import "server-only";
import type { DocumentData } from "firebase-admin/firestore";
import { getAccounts, type Account } from "@/lib/auth/user-auth";
import { adminDb } from "@/lib/firebase/admin-db";
import { TEACHER_ROLE } from "@/lib/teachers/role";
import type { Teacher } from "@/types/teacher";
import { toDate } from "@/utils/date/date";
import { isDocId } from "@/utils/validation/exam-validation";

/** Чего нет в документе (старые записи), берётся из аккаунта. */
function toTeacher(id: string, data: DocumentData, account?: Account): Teacher {
    return {
        id,
        name: typeof data.name === "string" ? data.name : "",
        email: typeof data.email === "string" ? data.email : "",
        photo: typeof data.photoURL === "string" && data.photoURL ? data.photoURL : account?.photo ?? null,
        createdAt: toDate(data.createdAt)?.toISOString() ?? account?.createdAt ?? null,
        lastLoginAt: toDate(data.lastLoginAt)?.toISOString() ?? account?.lastLoginAt ?? null,
        hasAccess: account?.isAdmin ?? false,
    };
}

/** Преподаватели по имени. */
export async function listTeachers(): Promise<Teacher[]> {
    const { docs } = await adminDb().collection("users").where("role", "==", TEACHER_ROLE).get();
    const accounts = await getAccounts(docs.map(doc => doc.id));
    return docs
        .map(doc => toTeacher(doc.id, doc.data(), accounts.get(doc.id)))
        .sort((a, b) => (a.name || a.email).localeCompare(b.name || b.email));
}

/** null, если такого человека нет или он не преподаватель. */
export async function getTeacher(id: string): Promise<Teacher | null> {
    if (!isDocId(id)) return null;
    const [doc, accounts] = await Promise.all([adminDb().collection("users").doc(id).get(), getAccounts([id])]);
    const data = doc.data();
    return data?.role === TEACHER_ROLE ? toTeacher(id, data, accounts.get(id)) : null;
}
