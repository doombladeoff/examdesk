import "server-only";
import type { DocumentData } from "firebase-admin/firestore";
import { listActivity } from "@/lib/exams/exam-activity";
import { HIDDEN_RUN, RUNS_COLLECTION, findExamRun } from "@/lib/exams/exam-runs";
import { listExamStudents, readExam, type Exam } from "@/lib/exams/exams";
import { adminDb } from "@/lib/firebase/admin-db";
import { writeInBatches } from "@/lib/firebase/batch";
import type { ExamRunReport, RunStudent } from "@/types/exam-run";
import { toDate } from "@/utils/date/date";
import { readDevices } from "@/utils/devices/devices";
import { readSchedule } from "@/utils/exams/schedule";
import { isExamId, normalizeEmail } from "@/utils/validation/exam-validation";

/** Отчёты о проведениях. Отдельно от истории: ей для списка эти данные не нужны. */
export const REPORTS_COLLECTION = "examRunReports";
/** Документ Firestore не больше 1 МБ: длинный список делится на части. */
const PART_SIZE = 1000;

const reports = () => adminDb().collection(REPORTS_COLLECTION);

/** Список студентов вместе с их отметками, пока они ещё есть в самом экзамене. */
async function readStudents(exam: Exam): Promise<RunStudent[]> {
    const [students, activity] = await Promise.all([listExamStudents(exam), listActivity(exam)]);
    const byEmail = new Map(activity.map(item => [item.email, item]));
    return students.map(({ name, email: address, group, ticketNumber }) => {
        const email = normalizeEmail(address);
        const seen = email ? byEmail.get(email) : undefined;
        return {
            name,
            email,
            group,
            ticketNumber,
            enteredAt: seen?.enteredAt ?? null,
            openedAt: seen?.openedAt ?? null,
            // Одно устройство ничего не говорит, а отчёт о большом экзамене от него растёт
            devices: seen && seen.devices.length > 1 ? seen.devices : [],
        };
    });
}

/**
 * Сохраняет список студентов и их отметки последнего проведения: в экзамене список могут изменить,
 * а отметки сотрёт следующий запуск. Второй раз отчёт не переписывается. Ошибка только пишется
 * в журнал: из-за отчёта экзамен не должен остаться незавершённым.
 */
export async function saveRunReport(examId: string) {
    try {
        const exam = await readExam(examId);
        if (!exam || exam.active || !exam.runId || exam.runId === HIDDEN_RUN) return;
        const { runId, schedule, ticketUrl } = exam;
        const db = adminDb();
        const [run, first] = await db.getAll(db.collection(RUNS_COLLECTION).doc(runId), reports().doc(`${runId}~0`));
        const finishedAt = run.data()?.finishedAt;
        if (!finishedAt || first.exists) return;

        const students = await readStudents(exam);
        const parts = Array.from({ length: Math.max(1, Math.ceil(students.length / PART_SIZE)) }, (_, part) => part);
        // Первая часть пишется последней: по ней видно, что отчёт сохранён целиком
        await writeInBatches(db, parts.reverse(), (batch, part) => batch.set(reports().doc(`${runId}~${part}`), {
            runId,
            examId,
            finishedAt,
            part,
            schedule,
            ticketUrl,
            students: students.slice(part * PART_SIZE, (part + 1) * PART_SIZE),
        }));
    }
    catch (error) {
        console.error("Could not save the run report", examId, error);
    }
}

function toStudent(data: DocumentData): RunStudent {
    const text = (value: unknown) => typeof value === "string" ? value : "";
    return {
        name: text(data.name),
        email: text(data.email),
        group: text(data.group),
        ticketNumber: typeof data.ticketNumber === "number" ? data.ticketNumber : null,
        enteredAt: toDate(data.enteredAt)?.toISOString() ?? null,
        openedAt: toDate(data.openedAt)?.toISOString() ?? null,
        devices: readDevices(data.devices),
    };
}

const byGroupAndName = (a: RunStudent, b: RunStudent) =>
    a.group.localeCompare(b.group, "uk", { numeric: true }) || a.name.localeCompare(b.name, "uk");

/** Отчёт о завершённом проведении. null: такого проведения нет или экзамен ещё идёт. */
export async function getRunReport(runId: string): Promise<ExamRunReport | null> {
    if (!isExamId(runId)) return null;
    const [found, saved] = await Promise.all([findExamRun(runId), reports().where("runId", "==", runId).get()]);
    if (!found) return null;
    const { run, examId } = found;

    const parts = saved.docs.map(doc => doc.data()).sort((a, b) => a.part - b.part);
    if (parts[0]?.part === 0) {
        return {
            run,
            examId,
            schedule: readSchedule(parts[0].schedule),
            ticketUrl: typeof parts[0].ticketUrl === "string" ? parts[0].ticketUrl : null,
            students: parts.flatMap(part => (part.students as DocumentData[]).map(toStudent)).sort(byGroupAndName),
        };
    }

    // Отчёта нет: экзамен завершён до их появления. Данные есть, пока экзамен не запускали снова
    const exam = examId ? await readExam(examId) : null;
    if (!exam || (exam.runId ?? exam.id) !== runId) return { run, examId, schedule: null, ticketUrl: null, students: null };
    return { run, examId, schedule: exam.schedule, ticketUrl: exam.ticketUrl, students: (await readStudents(exam)).sort(byGroupAndName) };
}
