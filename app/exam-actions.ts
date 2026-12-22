"use server";

import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin-db";
import { getVerifiedSession } from "@/lib/session";
import { revalidatePath } from "next/cache";

export async function saveExamName(name: string): Promise<string> {
    const session = await getVerifiedSession();
    if (!session?.isAdmin || typeof name !== "string" || !name.trim() || name.trim().length > 120) {
        throw new Error("Invalid request");
    }
    const value = name.trim();
    const current = await adminDb().collection("examSession").doc("status").get();
    if (current.data()?.active === true || current.data()?.renamingTo) throw new Error("Exam is active");
    await adminDb().collection("examSession").doc("status").set({ name: value }, { merge: true });
    revalidatePath("/");
    revalidatePath("/admin/exam");
    revalidatePath("/admin/assign-tickets");
    return value;
}

/** Переименовывает текущий экзамен и сохраняет назначения студентов. */
export async function renameExam(name: string): Promise<string> {
    const session = await getVerifiedSession();
    if (!session?.isAdmin || typeof name !== "string" || !name.trim() || name.trim().length > 120) {
        throw new Error("Invalid request");
    }
    const db = adminDb();
    const ref = db.collection("examSession").doc("status");
    const nextName = name.trim();
    const oldName = await db.runTransaction(async (tx) => {
        const data = (await tx.get(ref)).data();
        if (typeof data?.name !== "string" || !data.name) throw new Error("Exam not found");
        if (data.renamingTo && data.renamingTo !== nextName) throw new Error("Rename in progress");
        if (data.name !== nextName) tx.set(ref, { renamingTo: nextName }, { merge: true });
        return data.name as string;
    });
    if (oldName === nextName) return nextName;

    // Меняем только имя у студентов этого экзамена. Размер пакета ограничен Firestore.
    while (true) {
        const students = await db.collection("users").where("examName", "==", oldName).limit(400).get();
        if (students.empty) break;
        const batch = db.batch();
        students.docs.forEach(doc =>
            batch.update(doc.ref, { examName: nextName }, { lastUpdateTime: doc.updateTime }));
        await batch.commit();
    }
    await db.runTransaction(async (tx) => {
        const data = (await tx.get(ref)).data();
        if (data?.name === nextName) return;
        if (data?.name !== oldName || data?.renamingTo !== nextName) throw new Error("Exam changed");
        tx.set(ref, { name: nextName, renamingTo: FieldValue.delete() }, { merge: true });
    });
    revalidatePath("/");
    revalidatePath("/admin/exam");
    revalidatePath("/admin/assign-tickets");
    revalidatePath("/admin/students", "layout");
    return nextName;
}

export async function setExamActive(active: boolean): Promise<boolean> {
    const session = await getVerifiedSession();
    if (!session?.isAdmin || typeof active !== "boolean") {
        throw new Error("Unauthorized");
    }
    if (active) {
        const status = await adminDb().collection("examSession").doc("status").get();
        if (typeof status.data()?.name !== "string" || !status.data()?.name.trim()) {
            throw new Error("Exam name required");
        }
    }
    await adminDb().collection("examSession").doc("status").set(
        {
            active,
            [active ? "startedAt" : "finishedAt"]: FieldValue.serverTimestamp(),
        },
        { merge: true },
    );
    revalidatePath("/admin/exam");
    return active;
}
