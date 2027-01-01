import { beforeEach, expect, it, vi } from "vitest";

type Data = Record<string, unknown>;
const { store, state } = vi.hoisted(() => ({
    store: new Map<string, Record<string, unknown>>(),
    state: { students: [] as Record<string, unknown>[], activity: [] as Record<string, unknown>[], fail: false },
}));

vi.mock("server-only", () => ({}));
vi.mock("firebase-admin/firestore", () => ({ FieldValue: {}, Timestamp: {} }));
vi.mock("@/lib/exams/exam-activity", () => ({ listActivity: async () => state.activity }));
vi.mock("@/lib/exams/exams", () => ({
    listFinishedExams: async () => [],
    readExam: async (id: string) => store.get(`exam/${id}`) ?? null,
    listExamStudents: async () => {
        if (state.fail) throw new Error("offline");
        return state.students;
    },
}));
vi.mock("@/lib/firebase/batch", () => ({
    writeInBatches: async (_db: unknown, items: unknown[], write: (batch: unknown, item: unknown) => void) =>
        items.forEach(item => write({ set: (path: unknown, data: Data) => store.set(String(path), data) }, item)),
}));
vi.mock("@/lib/firebase/admin-db", () => {
    const read = (path: string) => ({ exists: store.has(path), data: () => store.get(path) });
    return {
        adminDb: () => ({
            getAll: async (...paths: { path: string }[]) => paths.map(({ path }) => read(path)),
            collection: (name: string) => ({
                doc: (id: string) => ({ path: `${name}/${id}`, get: async () => read(`${name}/${id}`), toString: () => `${name}/${id}` }),
                where: (_field: string, _operator: string, runId: string) => ({
                    get: async () => ({
                        docs: [...store].filter(([key, data]) => key.startsWith(`${name}/`) && data.runId === runId).map(([, data]) => ({ data: () => data })),
                    }),
                }),
            }),
        }),
    };
});

import { getRunReport, saveRunReport } from "./run-report";

const at = "2026-12-29T10:00:00.000Z";
const exam = { id: "math", name: "Math", active: false, runId: "run1", schedule: { date: "2026-12-29", start: null, end: null }, ticketUrl: "https://example.com/t.pdf", startedAt: null, finishedAt: at };
const student = (n: number) => ({ name: `Student ${n}`, email: `S${n}@Example.com`, group: "A-1", ticketNumber: n });
const device = { browser: "Chrome", system: "Windows", ip: "1.1.1.1", at };
const reports = () => [...store.keys()].filter(key => key.startsWith("examRunReports/")).sort();

beforeEach(() => {
    store.clear();
    store.set("exam/math", exam);
    store.set("examRuns/run1", { examId: "math", name: "Math", finishedAt: at });
    state.students = [student(2), student(1)];
    state.activity = [{ email: "s1@example.com", enteredAt: at, openedAt: null, devices: [{ ...device }] }];
    state.fail = false;
});

it("keeps the students and their activity after the exam is changed", async () => {
    await saveRunReport("math");
    state.students = [];
    state.activity = [];
    store.delete("exam/math");
    const report = await getRunReport("run1");
    expect(report).toMatchObject({ run: { id: "run1", name: "Math" }, ticketUrl: exam.ticketUrl, schedule: exam.schedule });
    expect(report?.students).toEqual([
        { name: "Student 1", email: "s1@example.com", group: "A-1", ticketNumber: 1, enteredAt: at, openedAt: null, devices: [] },
        { name: "Student 2", email: "s2@example.com", group: "A-1", ticketNumber: 2, enteredAt: null, openedAt: null, devices: [] },
    ]);
});

it("keeps the devices only when there are several", async () => {
    state.activity = [{ email: "s1@example.com", enteredAt: at, openedAt: at, devices: [device, { ...device, system: "Android" }] }];
    await saveRunReport("math");
    expect((await getRunReport("run1"))?.students?.map(item => item.devices.length)).toEqual([2, 0]);
});

it("does not save a running exam and never rewrites a saved report", async () => {
    store.set("exam/math", { ...exam, active: true });
    await saveRunReport("math");
    expect(reports()).toEqual([]);
    store.set("exam/math", exam);
    await saveRunReport("math");
    state.students = [];
    await saveRunReport("math");
    expect((await getRunReport("run1"))?.students).toHaveLength(2);
});

it("splits a long list into parts and reads it back whole", async () => {
    state.students = Array.from({ length: 2300 }, (_, n) => student(n));
    await saveRunReport("math");
    expect(reports()).toEqual(["examRunReports/run1~0", "examRunReports/run1~1", "examRunReports/run1~2"]);
    expect((await getRunReport("run1"))?.students).toHaveLength(2300);
});

it("reads the exam itself until it is started again", async () => {
    expect((await getRunReport("run1"))?.students).toHaveLength(2);
    store.set("exam/math", { ...exam, runId: "run2" });
    expect(await getRunReport("run1")).toMatchObject({ run: { name: "Math" }, students: null, ticketUrl: null });
});

it("shows nothing for an unknown, running or removed run", async () => {
    store.set("examRuns/live", { examId: "math", name: "Math", finishedAt: null });
    store.set("exam/hidden", { ...exam, id: "hidden", runId: "hidden" });
    for (const id of ["missing", "live", "hidden", "a/b"]) expect(await getRunReport(id)).toBeNull();
});

it("does not stop the exam from finishing when saving fails", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    state.fail = true;
    await expect(saveRunReport("math")).resolves.toBeUndefined();
    expect(log).toHaveBeenCalled();
    expect(reports()).toEqual([]);
    log.mockRestore();
});
