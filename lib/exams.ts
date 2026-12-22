import "server-only";
import { adminDb } from "@/lib/firebase/admin-db";
import { toDate } from "@/utils/date";
import type { DocumentData } from "firebase-admin/firestore";
import type { Student } from "@/types/student";

export type Exam = { id: string; name: string; ticketUrl: string; active: boolean; deleting: boolean; createdAt: string | null; studentVersion: string | null; revision: number };

function toExam(id: string, data: DocumentData): Exam {
    return {
        id,
        name: typeof data.name === "string" ? data.name : "",
        ticketUrl: typeof data.ticketUrl === "string" ? data.ticketUrl : "",
        active: data.active === true,
        deleting: data.deleting === true,
        createdAt: toDate(data.createdAt)?.toISOString() ?? null,
        studentVersion: typeof data.studentVersion === "string" ? data.studentVersion : null,
        revision: typeof data.revision === "number" ? data.revision : 0,
    };
}

export function studentKey(email: string, version?: string | null) {
    const key = encodeURIComponent(email.trim().toLowerCase());
    return version ? `${version}~${key}` : key;
}

export async function listExams(): Promise<Exam[]> {
    const snap = await adminDb().collection("exam").where("ready", "==", true).get();
    return snap.docs.map(doc => toExam(doc.id, doc.data()))
        .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
}

export async function findExam(id: string): Promise<Exam | null> {
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) return null;
    const doc = await adminDb().collection("exam").doc(id).get();
    const data = doc.data();
    return data?.ready === true && data.deleting !== true ? toExam(doc.id, data) : null;
}

export async function findExamStudent(id: string, email: string): Promise<{ exam: Exam; student: Student } | null> {
    if (!email || email.length > 254) return null;
    const exam = await findExam(id);
    if (!exam) return null;
    const doc = await adminDb().collection("exam").doc(id).collection("students").doc(studentKey(email, exam.studentVersion)).get();
    const data = doc.data();
    if (!data) return null;
    return {
        exam,
        student: {
            id: doc.id,
            name: typeof data.name === "string" ? data.name : "",
            email: typeof data.email === "string" ? data.email : "",
            group: typeof data.group === "string" ? data.group : "",
            lastLoginAt: null,
            ticketNumber: typeof data.ticketNumber === "number" ? data.ticketNumber : null,
            ticketUrl: exam.ticketUrl,
            examName: exam.name,
        },
    };
}

export async function listStudentExams(email: string): Promise<Exam[]> {
    if (!email || email.length > 254) return [];
    const exams = (await listExams()).filter(exam => !exam.deleting);
    if (!exams.length) return [];
    const db = adminDb();
    const docs = await db.getAll(...exams.map(exam =>
        db.collection("exam").doc(exam.id).collection("students").doc(studentKey(email, exam.studentVersion))));
    return exams.filter((_, i) => docs[i].exists);
}

export async function getExamForEditing(id: string) {
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) return null;
    const ref = adminDb().collection("exam").doc(id);
    const doc = await ref.get();
    const data = doc.data();
    if (data?.ready !== true || data.deleting === true) return null;
    const exam = toExam(id, data);
    const snapshot = exam.studentVersion
        ? await ref.collection("students").where("version", "==", exam.studentVersion).get()
        : await ref.collection("students").get();
    const students = snapshot.docs.filter(d => exam.studentVersion ? true : !d.data().version).map((d) => {
        const student = d.data();
        return {
            name: typeof student.name === "string" ? student.name : "",
            email: typeof student.email === "string" ? student.email : "",
            group: typeof student.group === "string" ? student.group : "",
            ticketNumber: typeof student.ticketNumber === "number" ? student.ticketNumber : null,
            choice: "",
        };
    });
    return { id, name: exam.name, ticketUrl: exam.ticketUrl, students, revision: typeof data.revision === "number" ? data.revision : 0 };
}
