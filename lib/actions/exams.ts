"use server";

import { FieldValue } from "firebase-admin/firestore";
import { revalidatePath } from "next/cache";
import { adminDb } from "@/lib/firebase/admin-db";
import { assertAdmin } from "@/lib/auth/guards";
import { ACTIVITY } from "@/lib/exams/exam-activity";
import { examStudents, findExam, forgetLiveExam, isCurrentExam, listExamStudents, studentKey } from "@/lib/exams/exams";
import { recordEarlierRun, recordRunFinish, recordRunStart } from "@/lib/exams/exam-runs";
import { saveRunReport } from "@/lib/exams/run-report";
import { deleteByQuery, writeInBatches } from "@/lib/firebase/batch";
import { getTicketCount } from "@/lib/pdf/ticket-pdf";
import { getDriveFileId } from "@/lib/tickets/ticket-link";
import type { Answer } from "@/types/answer";
import type { ExamSchedule } from "@/types/exam-schedule";
import { checkExamData, type ExamCheck } from "@/utils/exams/check-exam";
import { findScheduleError, readSchedule } from "@/utils/exams/schedule";
import { distributeTickets } from "@/utils/tickets/distribute-tickets";
import { MAX_ARCHIVE_ACTION, MAX_EXAM_STUDENTS, findStudentRowError, isExamId, isTicketLink, isValidName, normalizeEmail } from "@/utils/validation/exam-validation";
import { randomUUID } from "node:crypto";

/** Страницы, на которых виден экзамен. */
function refreshExam(id?: string) {
    if (id) forgetLiveExam(id);
    revalidatePath("/exam");
    revalidatePath("/exam/archive");
    revalidatePath("/");
    revalidatePath("/student/exam/[id]", "page");
}

function validateMetadata(name: string, ticketUrl: string) {
    if (!isValidName(name) || !isTicketLink(ticketUrl)) throw new Error("Invalid exam");
}

export type ExamOptions = {
    schedule: ExamSchedule;
    /** Билеты не повторяются ни у кого, а не только внутри группы. */
    uniqueTickets: boolean;
};

function validateOptions({ schedule, uniqueTickets }: ExamOptions): ExamOptions {
    if (!schedule || findScheduleError(schedule) || typeof uniqueTickets !== "boolean") throw new Error("Invalid schedule");
    return { schedule: readSchedule(schedule), uniqueTickets };
}

function validateStudents(students: Answer[]) {
    if (!Array.isArray(students) || students.length > MAX_EXAM_STUDENTS) throw new Error("Invalid students");
    if (findStudentRowError(students)) throw new Error("Invalid student");
    return students.map(student => ({
        email: normalizeEmail(student?.email),
        name: typeof student?.name === "string" ? student.name.trim() : "",
        group: typeof student?.group === "string" ? student.group.trim().slice(0, 100) : "",
        ticketNumber: student?.ticketNumber ?? null,
    }));
}

function assignmentKey(email: string, version?: string | null) {
    if (email) return studentKey(email, version);
    const key = `unassigned~${randomUUID()}`;
    return version ? `${version}~${key}` : key;
}

/** Сколько билетов (страниц) в PDF по ссылке. null: файл недоступен или это не Google Drive. */
export async function countTickets(ticketUrl: string): Promise<number | null> {
    await assertAdmin();
    const fileId = getDriveFileId(ticketUrl);
    if (!fileId) return null;
    try {
        return await getTicketCount(fileId);
    }
    catch (error) {
        console.error("Could not count tickets", error);
        return null;
    }
}

export async function createExam(name: string, ticketUrl: string, students: Answer[], options: ExamOptions) {
    await assertAdmin();
    validateMetadata(name, ticketUrl);
    const extra = validateOptions(options);
    const normalized = validateStudents(students);
    const db = adminDb();
    const ref = db.collection("exam").doc();
    await ref.set({
        name: name.trim(),
        ticketUrl: ticketUrl.trim(),
        ...extra,
        active: false,
        ready: false,
        createdAt: FieldValue.serverTimestamp(),
    });
    try {
        await writeInBatches(db, normalized, (batch, student) =>
            batch.set(ref.collection("students").doc(assignmentKey(student.email)), student));
        await ref.update({ ready: true });
    }
    catch (error) {
        // Incomplete exams remain hidden and cannot be started.
        console.error("Exam creation failed", ref.id, error);
        throw new Error("Could not create exam");
    }
    refreshExam();
    return ref.id;
}

export async function editExam(id: string, revision: number, name: string, ticketUrl: string, students: Answer[] | null, options: ExamOptions) {
    await assertAdmin();
    if (!isExamId(id) || !Number.isSafeInteger(revision) || revision < 0) throw new Error("Invalid request");
    validateMetadata(name, ticketUrl);
    const extra = validateOptions(options);
    const normalized = students === null ? [] : validateStudents(students);
    const db = adminDb();
    const ref = db.collection("exam").doc(id);
    const version = students ? randomUUID() : null;
    const staged = version
        ? normalized.map(student => ({ student, doc: ref.collection("students").doc(assignmentKey(student.email, version)) }))
        : [];
    let committed = false;
    let previousVersion: string | null = null;
    try {
        await writeInBatches(db, staged, (batch, { student, doc }) => batch.set(doc, { ...student, version }));
        previousVersion = await db.runTransaction(async (tx) => {
            const data = (await tx.get(ref)).data();
            if (!isCurrentExam(data) || (data.revision ?? 0) !== revision) throw new Error("Exam changed");
            tx.update(ref, {
                name: name.trim(),
                ticketUrl: ticketUrl.trim(),
                ...extra,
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
                await writeInBatches(db, staged, (batch, { doc }) => batch.delete(doc));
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
            await writeInBatches(db, docs, (batch, doc) => batch.delete(doc.ref));
        }
        catch (error) { console.error("Could not remove previous students", error); }
    }
    refreshExam(id);
}

/** Новый экзамен с тем же PDF и пустым списком студентов. */
export async function copyExam(id: string, name: string) {
    await assertAdmin();
    if (!isExamId(id)) throw new Error("Invalid request");
    const db = adminDb();
    const source = (await db.collection("exam").doc(id).get()).data();
    if (!isCurrentExam(source)) throw new Error("Exam not found");
    validateMetadata(name, source.ticketUrl);
    await db.collection("exam").add({
        name: name.trim(),
        ticketUrl: source.ticketUrl,
        active: false,
        ready: true,
        createdAt: FieldValue.serverTimestamp(),
    });
    refreshExam();
}

/** Проверка перед запуском. Ничего не меняет: запускать экзамен с замечаниями можно. */
export async function checkExam(id: string): Promise<ExamCheck> {
    await assertAdmin();
    const exam = await findExam(id);
    if (!exam) throw new Error("Exam not found");
    const fileId = getDriveFileId(exam.ticketUrl);
    const [students, pages] = await Promise.all([
        listExamStudents(exam),
        fileId
            ? getTicketCount(fileId).catch((error) => {
                    console.error("Could not check tickets", error);
                    return null;
                })
            : null,
    ]);
    return checkExamData(students, {
        unique: exam.uniqueTickets === true,
        pdf: !fileId ? "external" : pages ? "ok" : "failed",
        pages: pages || null,
    });
}

export type AssignResult =
    | { ok: true; check: ExamCheck }
    /** pdf: страницы не посчитать. few: в группе (или во всём списке) билетов меньше, чем студентов. */
    | { ok: false; reason: "pdf" }
    | { ok: false; reason: "few"; group: string | null; students: number; tickets: number };

/** Раздаёт случайные билеты тем, у кого их нет. Уже назначенные номера не меняются. */
export async function assignMissingTickets(id: string): Promise<AssignResult> {
    await assertAdmin();
    const exam = await findExam(id);
    if (!exam || exam.active) throw new Error("Exam cannot be changed");
    const pages = await countTickets(exam.ticketUrl);
    if (!pages) return { ok: false, reason: "pdf" };

    const unique = exam.uniqueTickets === true;
    const result = distributeTickets(await listExamStudents(exam), pages, { keep: true, together: unique });
    if (!result.ok) {
        const { group, students, tickets } = result;
        return { ok: false, reason: "few", group: unique ? null : group, students, tickets };
    }
    // Как и форма: новая версия списка целиком, а при чужой правке ничего не сохраняется
    if (result.assigned) {
        await editExam(id, exam.revision, exam.name, exam.ticketUrl, result.students, { schedule: exam.schedule, uniqueTickets: unique });
    }
    return { ok: true, check: checkExamData(result.students, { unique, pdf: "ok", pages }) };
}

export async function setExamStatus(id: string, active: boolean) {
    const admin = await assertAdmin();
    if (!isExamId(id) || typeof active !== "boolean") throw new Error("Invalid request");
    const db = adminDb();
    const ref = db.collection("exam").doc(id);
    // Новый запуск начнёт отметки студентов заново: прошлые должны остаться в отчёте
    if (active) await saveRunReport(id);
    await db.runTransaction(async (tx) => {
        const data = (await tx.get(ref)).data();
        if (!isCurrentExam(data)) throw new Error("Exam not found");
        // Второй администратор или вторая вкладка: повторное нажатие не начинает новое проведение
        if ((data.active === true) === active) return;
        if (active) {
            const students = (await tx.get(examStudents(id, data.studentVersion).count())).data().count;
            // Кнопка в списке уже недоступна, но список мог измениться в другой вкладке
            if (!students) throw new Error("Exam has no students");
            tx.update(ref, { active, startedAt: FieldValue.serverTimestamp(), ...recordRunStart(tx, id, data, admin, students) });
        }
        else tx.update(ref, { active, finishedAt: FieldValue.serverTimestamp(), ...recordRunFinish(tx, id, data, admin) });
    });
    if (!active) await saveRunReport(id);
    refreshExam(id);
}

/** Убирает экзамен из работы: студенты его больше не видят, список и PDF сохраняются. */
export async function archiveExam(id: string) {
    const admin = await assertAdmin();
    if (!isExamId(id)) throw new Error("Invalid request");
    const db = adminDb();
    const ref = db.collection("exam").doc(id);
    await db.runTransaction(async (tx) => {
        const data = (await tx.get(ref)).data();
        if (!isCurrentExam(data)) throw new Error("Exam not found");
        tx.update(ref, {
            archived: true,
            archivedAt: FieldValue.serverTimestamp(),
            active: false,
            ...(data.active === true ? { finishedAt: FieldValue.serverTimestamp(), ...recordRunFinish(tx, id, data, admin) } : {}),
        });
    });
    await saveRunReport(id);
    refreshExam(id);
}

/** Возвращает экзамен из архива остановленным, даже если его убрали во время работы. */
async function restoreExam(id: string) {
    const db = adminDb();
    const ref = db.collection("exam").doc(id);
    await db.runTransaction(async (tx) => {
        const data = (await tx.get(ref)).data();
        if (data?.archived !== true || data.deleting === true) throw new Error("Exam not found");
        tx.update(ref, { archived: false, archivedAt: null });
    });
}

/** Удаляет навсегда. Только из архива: экзамен в работе сначала переносят туда. */
async function deleteExam(id: string) {
    const db = adminDb();
    const ref = db.collection("exam").doc(id);
    await saveRunReport(id);
    const exists = await db.runTransaction(async (tx) => {
        const doc = await tx.get(ref);
        if (!doc.exists) return false;
        const data = doc.data();
        if (data?.ready !== true || isCurrentExam(data)) throw new Error("Exam is not archived");
        recordEarlierRun(tx, id, data);
        tx.update(ref, { deleting: true, active: false });
        return true;
    });
    if (exists) {
        // Keep the parent until all student documents have been removed so deletion can be retried.
        await deleteByQuery(db, ref.collection("students"));
        await deleteByQuery(db, ref.collection(ACTIVITY));
        await ref.delete();
    }
}

/** Выполняет действие над каждым экзаменом. Ошибка в одном не мешает остальным, но о ней сообщает общий ответ. */
async function forEachExam(ids: string[], action: (id: string) => Promise<void>) {
    await assertAdmin();
    if (!Array.isArray(ids) || !ids.length || ids.length > MAX_ARCHIVE_ACTION || !ids.every(isExamId)) throw new Error("Invalid request");
    const errors: unknown[] = [];
    // По очереди: удаление одного экзамена само идёт большими пакетами
    for (const id of new Set(ids)) {
        try {
            await action(id);
        }
        catch (error) { errors.push(error); }
        refreshExam(id);
    }
    if (errors.length) throw errors[0];
}

/** Возвращает экзамены из архива в список. */
export async function restoreExams(ids: string[]) {
    await forEachExam(ids, restoreExam);
}

/** Удаляет экзамены из архива навсегда. */
export async function deleteExams(ids: string[]) {
    await forEachExam(ids, deleteExam);
}
