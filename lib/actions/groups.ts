"use server";

import { FieldValue } from "firebase-admin/firestore";
import { revalidatePath } from "next/cache";
import { assertAdmin } from "@/lib/auth/guards";
import { adminDb } from "@/lib/firebase/admin-db";
import { STUDENT_GROUPS, forgetGroups, groupVersion } from "@/lib/groups/groups";
import type { GroupStudent } from "@/types/group";
import { areValidGroupStudents, isValidGroupName, type GroupDraft } from "@/utils/groups/groups";
import { MAX_GROUPS_IMPORT, isDocId, normalizeEmail } from "@/utils/validation/exam-validation";

function refresh() {
    forgetGroups();
    revalidatePath("/");
    revalidatePath("/admin/students", "layout");
    revalidatePath("/exam/create");
    revalidatePath("/exam/[id]/edit", "page");
}

const toStored = (students: GroupStudent[]) => students.map(({ name, email, group }) => ({
    name: name.trim(),
    email: normalizeEmail(email),
    ...(group?.trim() && { group: group.trim() }),
}));

/** Сохраняет группы. Если группа с таким названием уже есть, её список заменяется новым. */
export async function importGroups(groups: GroupDraft[]) {
    await assertAdmin();
    if (!Array.isArray(groups) || !groups.length || groups.length > MAX_GROUPS_IMPORT) throw new Error("Invalid request");
    if (!groups.every(group => isValidGroupName(group?.name) && areValidGroupStudents(group.students))) throw new Error("Invalid request");
    if (new Set(groups.map(group => group.name.trim())).size !== groups.length) throw new Error("Invalid request");

    const db = adminDb();
    const collection = db.collection(STUDENT_GROUPS);
    await db.runTransaction(async (tx) => {
        const found = await Promise.all(groups.map(group => tx.get(collection.where("name", "==", group.name.trim()).limit(1))));
        groups.forEach(({ name, students }, i) => {
            const existing = found[i].docs[0]?.ref;
            tx.set(existing ?? collection.doc(), {
                name: name.trim(),
                students: toStored(students),
                updatedAt: FieldValue.serverTimestamp(),
                ...(existing ? {} : { createdAt: FieldValue.serverTimestamp() }),
            }, { merge: true });
        });
    });
    refresh();
}

/**
 * Меняет название и список группы. Возвращает причину отказа, которую может исправить пользователь:
 * название занято или группу тем временем изменили. Экзамены хранят свою копию списка и не меняются.
 */
export async function updateGroup(id: string, version: string, { name, students }: GroupDraft): Promise<"name" | "changed" | null> {
    await assertAdmin();
    if (!isDocId(id) || typeof version !== "string" || !isValidGroupName(name) || !areValidGroupStudents(students)) throw new Error("Invalid request");
    const db = adminDb();
    const collection = db.collection(STUDENT_GROUPS);
    const refused = await db.runTransaction(async (tx) => {
        const [doc, same] = await Promise.all([
            tx.get(collection.doc(id)),
            tx.get(collection.where("name", "==", name.trim()).limit(2)),
        ]);
        if (!doc.exists || groupVersion(doc.updateTime) !== version) return "changed";
        if (same.docs.some(({ ref }) => ref.id !== id)) return "name";
        tx.update(doc.ref, { name: name.trim(), students: toStored(students), updatedAt: FieldValue.serverTimestamp() });
        return null;
    });
    // После отказа страница тоже загрузит свежий список
    refresh();
    return refused;
}

/** Удаляет группу. Экзамены хранят свою копию списка, поэтому не меняются. */
export async function deleteGroup(id: string) {
    await assertAdmin();
    if (!isDocId(id)) throw new Error("Invalid request");
    await adminDb().collection(STUDENT_GROUPS).doc(id).delete();
    refresh();
}
