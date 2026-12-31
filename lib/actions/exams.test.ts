import { beforeEach, expect, it, vi } from "vitest";
import type { Answer } from "@/types/answer";

type Data = Record<string, unknown>;
const { exams, runs, state } = vi.hoisted(() => ({
    exams: new Map<string, Record<string, unknown>>(),
    runs: new Map<string, Record<string, unknown>>(),
    state: { students: 0, admin: true, uid: "olena", reports: [] as string[], rows: [] as Answer[], saved: [] as Answer[], pages: 5 as number | null },
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("firebase-admin/firestore", () => ({ FieldValue: { serverTimestamp: () => "now" }, Timestamp: {} }));
vi.mock("@/lib/auth/guards", () => ({
    assertAdmin: async () => {
        if (!state.admin) throw new Error("Unauthorized");
        return { uid: state.uid, name: state.uid, email: `${state.uid}@example.com`, isAdmin: true };
    },
}));
vi.mock("@/lib/exams/exams", async importOriginal => ({
    ...await importOriginal<typeof import("@/lib/exams/exams")>(),
    forgetLiveExam: () => {},
    studentKey: (email: string) => email,
    listExamStudents: async () => state.rows,
    examStudents: () => ({ count: () => ({ get: async () => ({ data: () => ({ count: state.students }) }) }) }),
}));
// Отчёт читает экзамен таким, какой он в этот момент: по отметке видно, до или после записи его сохранили
vi.mock("@/lib/exams/run-report", () => ({
    saveRunReport: async (id: string) => void state.reports.push(`${exams.get(id)?.active ? "running" : "stopped"} ${state.students}`),
}));
vi.mock("@/lib/pdf/ticket-pdf", () => ({
    getTicketCount: async () => {
        if (state.pages === null) throw new Error("Drive is unavailable");
        return state.pages;
    },
}));
vi.mock("@/lib/firebase/batch", () => ({
    writeInBatches: async (_db: unknown, items: { student?: Answer }[]) => {
        if (items[0]?.student) state.saved = items.map(item => item.student!);
    },
    deleteByQuery: async () => {
        state.students = 0;
    },
}));
vi.mock("@/lib/firebase/admin-db", () => ({
    adminDb: () => {
        const doc = (id = "created") => ({
            id,
            set: async (data: Data) => void exams.set(id, data),
            get: async () => ({ exists: exams.has(id), data: () => exams.get(id) }),
            delete: async () => void exams.delete(id),
            collection: () => ({ doc: () => ({}), get: async () => ({ docs: [] }) }),
            update: (patch: Data) => void exams.set(id, { ...exams.get(id), ...patch }),
        });
        const runDoc = (id = `run${runs.size + 1}`) => ({
            id,
            set: (data: Data, merge?: { merge: boolean }) => void runs.set(id, merge ? { ...runs.get(id), ...data } : data),
        });
        type Ref = ReturnType<typeof doc>;
        type RunRef = ReturnType<typeof runDoc>;
        return {
            collection: (name: string) => name === "examRuns" ? { doc: runDoc } : ({ doc, add: async (data: Data) => void exams.set("copy", data) }),
            runTransaction: (run: (tx: unknown) => Promise<unknown>) =>
                run({
                    get: (ref: Ref) => ref.get(),
                    update: (ref: Ref, patch: Data) => ref.update(patch),
                    set: (ref: RunRef, data: Data, merge?: { merge: boolean }) => ref.set(data, merge),
                }),
        };
    },
}));

import { archiveExam, assignMissingTickets, copyExam, createExam, deleteExams, editExam, restoreExams, setExamStatus } from "./exams";

const ticketUrl = "https://drive.google.com/file/d/abc/view";

beforeEach(() => {
    exams.clear();
    runs.clear();
    state.reports = [];
    state.rows = [];
    state.saved = [];
    state.pages = 5;
    state.uid = "olena";
    exams.set("source", { name: "Math", ticketUrl, active: true, ready: true, studentVersion: "v1", startedAt: "before" });
    state.students = 0;
    state.admin = true;
});

it("copies only the PDF link and leaves the new exam stopped", async () => {
    await copyExam("source", " Math 2 ");
    expect(exams.get("copy")).toEqual({ name: "Math 2", ticketUrl, active: false, ready: true, createdAt: "now" });
    expect(exams.get("source")).toMatchObject({ name: "Math", active: true });
});

it("does not copy without a name, a source or administrator rights", async () => {
    await expect(copyExam("source", " ")).rejects.toThrow();
    await expect(copyExam("missing", "Math")).rejects.toThrow();
    exams.set("deleted", { ...exams.get("source"), deleting: true });
    await expect(copyExam("deleted", "Math")).rejects.toThrow();
    state.admin = false;
    await expect(copyExam("source", "Math")).rejects.toThrow("Unauthorized");
    expect(exams.has("copy")).toBe(false);
});

it("starts an exam only when it has students, but always lets it finish", async () => {
    await copyExam("source", "Math 2");
    await expect(setExamStatus("copy", true)).rejects.toThrow("no students");
    expect(exams.get("copy")).toMatchObject({ active: false });
    state.students = 1;
    await setExamStatus("copy", true);
    expect(exams.get("copy")).toMatchObject({ active: true });
    state.students = 0;
    await setExamStatus("copy", false);
    expect(exams.get("copy")).toMatchObject({ active: false });
});

it("archives a running exam, blocks work with it and restores it stopped", async () => {
    state.students = 3;
    await archiveExam("source");
    expect(exams.get("source")).toMatchObject({ archived: true, archivedAt: "now", active: false, finishedAt: "now", name: "Math", ticketUrl });
    expect(state.students).toBe(3);
    await expect(setExamStatus("source", true)).rejects.toThrow();
    await expect(copyExam("source", "Math 2")).rejects.toThrow();
    await expect(archiveExam("source")).rejects.toThrow();

    await restoreExams(["source"]);
    expect(exams.get("source")).toMatchObject({ archived: false, archivedAt: null, active: false });
    await setExamStatus("source", true);
    expect(exams.get("source")).toMatchObject({ active: true });
});

it("deletes for good only from the archive", async () => {
    state.students = 3;
    await expect(deleteExams(["source"])).rejects.toThrow("not archived");
    expect(exams.has("source")).toBe(true);
    expect(state.students).toBe(3);
    await archiveExam("source");
    await deleteExams(["source"]);
    expect(exams.has("source")).toBe(false);
    expect(state.students).toBe(0);
});

it("restores and deletes several archived exams, and one failure does not stop the others", async () => {
    const archived = { name: "Art", ticketUrl, ready: true, archived: true };
    for (const id of ["a", "b", "c", "d"]) exams.set(id, { ...archived });
    await restoreExams(["a", "b", "a"]);
    expect([exams.get("a"), exams.get("b")]).toMatchObject([{ archived: false }, { archived: false }]);
    expect(exams.get("c")).toMatchObject({ archived: true });

    // «source» не в архиве: его не удаляют, остальные удаляют
    await expect(deleteExams(["c", "source", "d"])).rejects.toThrow("not archived");
    expect([exams.has("c"), exams.has("source"), exams.has("d")]).toEqual([false, true, false]);

    await expect(deleteExams([])).rejects.toThrow("Invalid");
    await expect(restoreExams(["a/b"])).rejects.toThrow("Invalid");
});

it("can repeat an interrupted deletion but not restore the exam", async () => {
    exams.set("source", { ...exams.get("source"), deleting: true });
    await expect(restoreExams(["source"])).rejects.toThrow();
    await deleteExams(["source"]);
    expect(exams.has("source")).toBe(false);
});

it("archives, restores and deletes only for administrators", async () => {
    state.admin = false;
    await expect(archiveExam("source")).rejects.toThrow("Unauthorized");
    for (const action of [restoreExams, deleteExams]) await expect(action(["source"])).rejects.toThrow("Unauthorized");
    expect(exams.get("source")).toMatchObject({ active: true });
});

it("records every run with the people who started and finished it", async () => {
    exams.set("source", { ...exams.get("source"), active: false, startedAt: null });
    state.students = 2;
    await setExamStatus("source", true);
    expect(runs.get("run1")).toMatchObject({ examId: "source", name: "Math", students: 2, startedAt: "now", startedBy: { uid: "olena" }, finishedAt: null });
    state.uid = "maksym";
    await setExamStatus("source", true); // повторное нажатие
    expect(runs.size).toBe(1);
    await setExamStatus("source", false);
    expect(runs.get("run1")).toMatchObject({ startedBy: { uid: "olena" }, finishedAt: "now", finishedBy: { uid: "maksym" } });
    await setExamStatus("source", true);
    await archiveExam("source");
    await deleteExams(["source"]);
    expect(runs.size).toBe(2);
    expect(runs.get("run2")).toMatchObject({ startedBy: { uid: "maksym" }, finishedAt: "now" });
});

it("saves the report after finishing and before the data can be lost", async () => {
    state.students = 2;
    await setExamStatus("source", false);
    await setExamStatus("source", true);
    await archiveExam("source");
    await deleteExams(["source"]);
    expect(state.reports).toEqual(Array(4).fill("stopped 2"));
});

it("keeps runs that happened before the history existed", async () => {
    await setExamStatus("source", false);
    expect(runs.get("run1")).toMatchObject({ startedAt: "before", startedBy: null, finishedAt: "now", finishedBy: { uid: "olena" } });

    exams.set("old", { name: "Physics", ticketUrl, active: false, ready: true, startedAt: "then", finishedAt: "later" });
    state.students = 1;
    await setExamStatus("old", true);
    expect(runs.get("old")).toMatchObject({ name: "Physics", startedAt: "then", finishedAt: "later", startedBy: null });
    expect(runs.size).toBe(3);

    exams.set("removed", { name: "Art", ticketUrl, ready: true, archived: true, startedAt: "then", finishedAt: "later" });
    await deleteExams(["removed"]);
    expect(runs.get("removed")).toMatchObject({ name: "Art", finishedAt: "later" });
});

it("saves the date and time of an exam and rejects an impossible range", async () => {
    const schedule = { date: "2027-01-12", start: "10:00", end: "12:00" };
    await createExam("Math", ticketUrl, [], { schedule, uniqueTickets: true });
    expect(exams.get("created")).toMatchObject({ schedule, uniqueTickets: true, ready: true });

    const empty = { date: null, start: null, end: null };
    await editExam("source", 0, "Math", ticketUrl, null, { schedule: empty, uniqueTickets: false });
    expect(exams.get("source")).toMatchObject({ schedule: empty, uniqueTickets: false, revision: 1 });

    const wrong = { schedule: { ...schedule, end: "09:00" }, uniqueTickets: false };
    await expect(createExam("Math", ticketUrl, [], wrong)).rejects.toThrow();
    await expect(editExam("source", 1, "Math", ticketUrl, null, wrong)).rejects.toThrow();
    expect(exams.get("source")).toMatchObject({ revision: 1 });
});

const answer = (email: string, group: string, ticketNumber: number | null): Answer => ({ name: email, email: `${email}@example.com`, group, choice: "", ticketNumber });

it("gives tickets only to students who have none", async () => {
    exams.set("source", { ...exams.get("source"), active: false, uniqueTickets: true });
    state.rows = [answer("a", "1", 4), answer("b", "1", null), answer("c", "2", null)];
    expect(await assignMissingTickets("source")).toMatchObject({ ok: true, check: { withoutTicket: { total: 0 }, repeated: [], pages: 5 } });
    expect(state.saved.map(row => row.email)).toEqual(["a@example.com", "b@example.com", "c@example.com"]);
    expect(state.saved[0].ticketNumber).toBe(4);
    expect(new Set(state.saved.map(row => row.ticketNumber)).size).toBe(3);
    expect(exams.get("source")).toMatchObject({ name: "Math", ticketUrl, revision: 1, uniqueTickets: true, active: false });
});

it("saves nothing when tickets cannot be given", async () => {
    state.rows = [answer("a", "1", null), answer("b", "1", null)];
    await expect(assignMissingTickets("source")).rejects.toThrow(); // идёт
    exams.set("source", { ...exams.get("source"), active: false });
    state.pages = 1;
    expect(await assignMissingTickets("source")).toEqual({ ok: false, reason: "few", group: "1", students: 2, tickets: 1 });
    state.pages = null;
    expect(await assignMissingTickets("source")).toEqual({ ok: false, reason: "pdf" });
    state.admin = false;
    await expect(assignMissingTickets("source")).rejects.toThrow("Unauthorized");
    expect(state.saved).toEqual([]);
    expect(exams.get("source")).not.toHaveProperty("revision");
});
