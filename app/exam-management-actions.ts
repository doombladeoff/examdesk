"use server";

import { FieldValue } from "firebase-admin/firestore";
import { revalidatePath } from "next/cache";
import { adminDb } from "@/lib/firebase/admin-db";
import { getVerifiedSession } from "@/lib/session";
import { studentKey } from "@/lib/exams";
import { parseTicketLink } from "@/lib/ticketPreview";
import type { Answer } from "@/types/answer";
import { randomUUID } from "node:crypto";

function validateMetadata(name: string, ticketUrl: string) {
    if (typeof name !== "string" || !name.trim() || name.trim().length > 120
        || typeof ticketUrl !== "string" || ticketUrl.length > 2048 || !parseTicketLink(ticketUrl)) {
        throw new Error("Invalid exam");
    }
}

function validateStudents(students: Answer[]) {
    if (!Array.isArray(students) || students.length > 5000) throw new Error("Invalid students");
    const seen = new Set<string>();
    const normalized = students.map((student) => {
        const email = typeof student?.email === "string" ? student.email.trim().toLowerCase() : "";
        const name = typeof student?.name === "string" ? student.name.trim() : "";
        const ticketNumber = student?.ticketNumber ?? null;
        if ((email && (!/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(email) || seen.has(email))) || email.length > 254
            || name.length > 200 || (ticketNumber !== null && (!Number.isSafeInteger(ticketNumber) || ticketNumber < 1))) {
            throw new Error("Invalid student");
        }
        if (email) seen.add(email);
        return {
            email,
            name,
            group: typeof student?.group === "string" ? student.group.trim().slice(0, 100) : "",
            ticketNumber,
        };
    });
    return normalized;
}

function assignmentKey(email: string, version?: string | null) {
    if (email) return studentKey(email, version);
    const key = `unassigned~${randomUUID()}`;
    return version ? `${version}~${key}` : key;
}

export async function createExam(name: string, ticketUrl: string, students: Answer[]) {
    if (!(await getVerifiedSession())?.isAdmin) throw new Error("Unauthorized");
    validateMetadata(name, ticketUrl);
    const normalized = validateStudents(students);
    const db = adminDb();
    const ref = db.collection("exam").doc();
    await ref.set({
        name: name.trim(),
        ticketUrl: ticketUrl.trim(),
        active: false,
        ready: false,
        createdAt: FieldValue.serverTimestamp(),
    });
    try {
        for (let i = 0; i < normalized.length; i += 400) {
            const batch = db.batch();
            for (const student of normalized.slice(i, i + 400)) {
                batch.set(ref.collection("students").doc(assignmentKey(student.email)), student);
            }
            await batch.commit();
        }
        await ref.update({ ready: true });
    }
    catch (error) {
        // Incomplete exams remain hidden and cannot be started.
        console.error("Exam creation failed", ref.id, error);
        throw new Error("Could not create exam");
    }
    revalidatePath("/exam");
    revalidatePath("/");
    return ref.id;
}

export async function editExam(id: string, revision: number, name: string, ticketUrl: string, students: Answer[] | null) {
    if (!(await getVerifiedSession())?.isAdmin) throw new Error("Unauthorized");
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id) || !Number.isSafeInteger(revision) || revision < 0) throw new Error("Invalid request");
    validateMetadata(name, ticketUrl);
    const normalized = students === null ? [] : validateStudents(students);
    const db = adminDb();
    const ref = db.collection("exam").doc(id);
    const version = students ? randomUUID() : null;
    const staged = version ? normalized.map(s => ref.collection("students").doc(assignmentKey(s.email, version))) : [];
    let committed = false;
    let previousVersion: string | null = null;
    try {
        if (version) {
            for (let i = 0; i < normalized.length; i += 400) {
                const batch = db.batch();
                normalized.slice(i, i + 400).forEach((student, index) => {
                    batch.set(staged[i + index], { ...student, version });
                });
                await batch.commit();
            }
        }
        previousVersion = await db.runTransaction(async (tx) => {
            const data = (await tx.get(ref)).data();
            if (data?.ready !== true || data.deleting === true || (data.revision ?? 0) !== revision) throw new Error("Exam changed");
            tx.update(ref, {
                name: name.trim(),
                ticketUrl: ticketUrl.trim(),
                revision: revision + 1,
                ...(version ? { studentVersion: version } : {}),
                updatedAt: FieldValue.serverTimestamp(),
            });
            return typeof data.studentVersion === "string" ? data.studentVersion : null;
        });
        committed = true;
    }
    finally {
        if (!committed && staged.length) {
            try {
                // A failed response can follow a successful transaction.
                if ((await ref.get()).data()?.studentVersion === version) throw new Error("Version is already in use");
                for (let i = 0; i < staged.length; i += 400) {
                    const batch = db.batch();
                    staged.slice(i, i + 400).forEach(doc => batch.delete(doc));
                    await batch.commit();
                }
            }
            catch (error) { console.error("Could not remove staged students", error); }
        }
    }
    if (version) {
        try {
            const collection = ref.collection("students");
            const old = previousVersion
                ? await collection.where("version", "==", previousVersion).get()
                : await collection.get();
            const docs = old.docs.filter(doc => previousVersion ? true : !doc.data().version);
            for (let i = 0; i < docs.length; i += 400) {
                const batch = db.batch();
                docs.slice(i, i + 400).forEach(doc => batch.delete(doc.ref));
                await batch.commit();
            }
        }
        catch (error) { console.error("Could not remove previous students", error); }
    }
    revalidatePath("/exam");
    revalidatePath("/");
    revalidatePath("/student/exam/[id]", "page");
}

export async function setExamStatus(id: string, active: boolean) {
    if (!(await getVerifiedSession())?.isAdmin) throw new Error("Unauthorized");
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id) || typeof active !== "boolean") throw new Error("Invalid request");
    const db = adminDb();
    const ref = db.collection("exam").doc(id);
    await db.runTransaction(async (tx) => {
        const doc = await tx.get(ref);
        if (doc.data()?.ready !== true || doc.data()?.deleting === true) throw new Error("Exam not found");
        tx.update(ref, { active, [active ? "startedAt" : "finishedAt"]: FieldValue.serverTimestamp() });
    });
    revalidatePath("/exam");
    revalidatePath("/");
    revalidatePath("/student/exam/[id]", "page");
}

export async function deleteExam(id: string) {
    if (!(await getVerifiedSession())?.isAdmin) throw new Error("Unauthorized");
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) throw new Error("Invalid request");
    const db = adminDb();
    const ref = db.collection("exam").doc(id);
    const exists = await db.runTransaction(async (tx) => {
        const doc = await tx.get(ref);
        if (!doc.exists) return false;
        if (doc.data()?.ready !== true) throw new Error("Exam not found");
        tx.update(ref, { deleting: true, active: false });
        return true;
    });
    if (exists) {
        // Keep the parent until all student documents have been removed so deletion can be retried.
        while (true) {
            const students = await ref.collection("students").limit(400).get();
            if (students.empty) break;
            const batch = db.batch();
            students.docs.forEach(doc => batch.delete(doc.ref));
            await batch.commit();
        }
        await ref.delete();
    }
    revalidatePath("/exam");
    revalidatePath("/");
    revalidatePath("/student/exam/[id]", "page");
}
