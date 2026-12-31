import "server-only";
import { cache } from "react";
import { adminDb } from "@/lib/firebase/admin-db";
import { toDate } from "@/utils/date/date";
import type { DocumentData, Query } from "firebase-admin/firestore";
import { createTtlCache } from "@/lib/cache/ttl-cache";
import { summarizeStudents, type StudentsSummary } from "@/utils/exams/summarize-students";
import type { Answer } from "@/types/answer";
import type { ExamSchedule } from "@/types/exam-schedule";
import type { Student } from "@/types/student";
import { readSchedule } from "@/utils/exams/schedule";
import { MAX_EMAIL, isExamId, normalizeEmail } from "@/utils/validation/exam-validation";

export type Exam = { id: string; name: string; ticketUrl: string; active: boolean; deleting: boolean; archivedAt: string | null; createdAt: string | null; startedAt: string | null; finishedAt: string | null; studentVersion: string | null; revision: number; runId: string | null; schedule: ExamSchedule; uniqueTickets: boolean | null };

function toExam(id: string, data: DocumentData): Exam {
    return {
        id,
        name: typeof data.name === "string" ? data.name : "",
        ticketUrl: typeof data.ticketUrl === "string" ? data.ticketUrl : "",
        active: data.active === true,
        deleting: data.deleting === true,
        archivedAt: toDate(data.archivedAt)?.toISOString() ?? null,
        createdAt: toDate(data.createdAt)?.toISOString() ?? null,
        startedAt: toDate(data.startedAt)?.toISOString() ?? null,
        finishedAt: toDate(data.finishedAt)?.toISOString() ?? null,
        studentVersion: typeof data.studentVersion === "string" ? data.studentVersion : null,
        revision: typeof data.revision === "number" ? data.revision : 0,
        runId: typeof data.runId === "string" ? data.runId : null,
        schedule: readSchedule(data.schedule),
        // null: экзамен сохранён до появления этой отметки
        uniqueTickets: typeof data.uniqueTickets === "boolean" ? data.uniqueTickets : null,
    };
}

export function studentKey(email: string, version?: string | null) {
    const key = encodeURIComponent(normalizeEmail(email));
    return version ? `${version}~${key}` : key;
}

/** Экзамен в работе: готов, не в архиве и не удаляется. Только с такими можно что-то делать. */
export function isCurrentExam(data: DocumentData | undefined): data is DocumentData {
    return data?.ready === true && data.archived !== true && data.deleting !== true;
}

const newestFirst = (key: "createdAt" | "archivedAt") => (a: Exam, b: Exam) => (b[key] ?? "").localeCompare(a[key] ?? "");

/** Один запрос на рендер: главной нужны и текущие экзамены, и завершённые. */
const readyExams = cache(() => adminDb().collection("exam").where("ready", "==", true).get());

async function readExams(current: boolean) {
    const snap = await readyExams();
    return snap.docs.filter(doc => isCurrentExam(doc.data()) === current).map(doc => toExam(doc.id, doc.data()));
}

export async function listExams(): Promise<Exam[]> {
    return (await readExams(true)).sort(newestFirst("createdAt"));
}

/** Архив. Сюда же попадают экзамены, удаление которых прервалось: его можно повторить. */
export async function listArchivedExams(): Promise<Exam[]> {
    return (await readExams(false)).sort(newestFirst("archivedAt"));
}

/** Завершённые экзамены вместе с архивом. */
export async function listFinishedExams(): Promise<Exam[]> {
    return (await readyExams()).docs.map(doc => toExam(doc.id, doc.data())).filter(exam => !exam.active && exam.finishedAt);
}

/** Идёт ли сейчас хоть один экзамен. При завершении, архивации и удалении active сбрасывается. */
export async function hasActiveExam() {
    return !(await adminDb().collection("exam").where("active", "==", true).limit(1).select().get()).empty;
}

/** Экзамен в любом состоянии, в том числе из архива. */
export async function readExam(id: string): Promise<Exam | null> {
    const doc = await adminDb().collection("exam").doc(id).get();
    const data = doc.data();
    return data?.ready === true ? toExam(doc.id, data) : null;
}

export async function findExam(id: string): Promise<Exam | null> {
    if (!isExamId(id)) return null;
    const doc = await adminDb().collection("exam").doc(id).get();
    const data = doc.data();
    return isCurrentExam(data) ? toExam(doc.id, data) : null;
}

/**
 * Открытая страница экзамена спрашивает статус каждые 5–60 секунд у каждого студента.
 * Экзамен один на всех, а назначение меняется только вместе с версией списка,
 * поэтому оба значения недолго хранятся в памяти. Билет, PDF и запись событий
 * этим кешем не пользуются: там права всегда проверяются по базе.
 */
const liveExams = createTtlCache<Exam>({ ttlMs: 4_000 });
const assignments = createTtlCache<true>({ ttlMs: 60_000, maxEntries: 10_000 });

/** Сбросить после изменения экзамена. В других процессах данные обновятся за ttlMs. */
export function forgetLiveExam(id: string) {
    liveExams.delete(id);
}

/** Экзамен для опроса статуса. email: проверить, что студент в списке; null: администратор. */
export async function getLiveExam(id: string, email: string | null): Promise<Exam | null> {
    if (!isExamId(id)) return null;
    const exam = await liveExams.get(id, () => findExam(id));
    if (!exam || email === null) return exam;
    if (!email || email.length > MAX_EMAIL) return null;

    const key = studentKey(email, exam.studentVersion);
    const assigned = await assignments.get(`${id}/${key}`, async () => {
        const doc = await adminDb().collection("exam").doc(id).collection("students").doc(key).get();
        return doc.exists || null;
    });
    return assigned ? exam : null;
}

export async function findExamStudent(id: string, email: string): Promise<{ exam: Exam; student: Student } | null> {
    if (!email || email.length > MAX_EMAIL) return null;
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

/** Экзамен студента и то, как он записан в списке этого экзамена. */
export type StudentAssignment = Exam & { student: { name: string; group: string; ticketNumber: number | null } };

export async function listStudentExams(email: string): Promise<StudentAssignment[]> {
    if (!email || email.length > MAX_EMAIL) return [];
    const exams = await listExams();
    if (!exams.length) return [];
    const db = adminDb();
    const docs = await db.getAll(...exams.map(exam =>
        db.collection("exam").doc(exam.id).collection("students").doc(studentKey(email, exam.studentVersion))));
    return exams.flatMap((exam, i) => {
        const data = docs[i].data();
        if (!data) return [];
        return [{
            ...exam,
            student: {
                name: typeof data.name === "string" ? data.name.trim() : "",
                group: typeof data.group === "string" ? data.group.trim() : "",
                ticketNumber: typeof data.ticketNumber === "number" ? data.ticketNumber : null,
            },
        }];
    });
}

/** Действующий список студентов: после правки старые версии удаляются не сразу. */
export function examStudents(id: string, version?: string | null): Query {
    const students = adminDb().collection("exam").doc(id).collection("students");
    return version ? students.where("version", "==", version) : students;
}

/**
 * Сводкам нужны все документы списка, а это чтение базы на каждого студента. Список меняется
 * только вместе с версией, поэтому одна версия хранится долго.
 */
const lists = createTtlCache<Answer[]>({ ttlMs: 60 * 60_000, maxEntries: 200 });

/** Список студентов для сводок. Для формы и проверки перед запуском есть listExamStudents: она читает базу всегда. */
export async function getExamStudents(exam: Pick<Exam, "id" | "studentVersion">): Promise<readonly Answer[]> {
    return await lists.get(`${exam.id}/${exam.studentVersion ?? ""}`, () => listExamStudents(exam)) ?? [];
}

export async function getStudentsSummary(exam: Pick<Exam, "id" | "studentVersion">): Promise<StudentsSummary> {
    return summarizeStudents(await getExamStudents(exam));
}

const counts = createTtlCache<number>({ ttlMs: 60 * 60_000 });

export async function countStudents({ id, studentVersion }: Pick<Exam, "id" | "studentVersion">) {
    return await counts.get(`${id}/${studentVersion ?? ""}`, async () => (await examStudents(id, studentVersion).count().get()).data().count) ?? 0;
}

/** Список студентов экзамена в том виде, в каком его показывает форма. */
export async function listExamStudents(exam: Pick<Exam, "id" | "studentVersion">): Promise<Answer[]> {
    const snapshot = await examStudents(exam.id, exam.studentVersion).get();
    return snapshot.docs.filter(d => exam.studentVersion ? true : !d.data().version).map((d) => {
        const student = d.data();
        return {
            name: typeof student.name === "string" ? student.name : "",
            email: typeof student.email === "string" ? student.email : "",
            group: typeof student.group === "string" ? student.group : "",
            ticketNumber: typeof student.ticketNumber === "number" ? student.ticketNumber : null,
            choice: "",
        };
    });
}

export async function getExamForEditing(id: string) {
    const exam = await findExam(id);
    if (!exam) return null;
    const { name, ticketUrl, revision, schedule, uniqueTickets } = exam;
    return { id, name, ticketUrl, revision, schedule, uniqueTickets, students: await listExamStudents(exam) };
}
