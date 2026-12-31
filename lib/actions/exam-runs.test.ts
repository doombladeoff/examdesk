import { beforeEach, expect, it, vi } from "vitest";

type Data = Record<string, unknown>;
const { store, state } = vi.hoisted(() => ({
    store: { examRunReports: new Map<string, Record<string, unknown>>(), examGradeTables: new Map<string, Record<string, unknown>>(), examGrades: new Map<string, Record<string, unknown>>(), exam: new Map<string, Record<string, unknown>>(), examRuns: new Map<string, Record<string, unknown>>() },
    state: { admin: true },
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("firebase-admin/firestore", () => ({ FieldValue: {}, Timestamp: { now: () => "2026-12-31" } }));
vi.mock("@/lib/auth/guards", () => ({
    assertAdmin: async () => {
        if (!state.admin) throw new Error("Unauthorized");
    },
}));
vi.mock("@/lib/exams/exam-activity", () => ({}));
vi.mock("@/lib/exams/exams", () => ({
    listFinishedExams: async () => [...store.exam]
        .filter(([, exam]) => !exam.active && exam.finishedAt)
        .map(([id, exam]) => ({ id, runId: exam.runId ?? null })),
}));
vi.mock("@/lib/grades/grades", () => ({ GRADES_COLLECTION: "examGrades" }));
vi.mock("@/lib/firebase/batch", () => ({
    writeInBatches: async () => {},
    deleteByQuery: async (_db: unknown, query: { remove: () => void }) => query.remove(),
}));
vi.mock("@/lib/firebase/admin-db", () => {
    type Test = (data: Data) => boolean;
    const query = (name: keyof typeof store, tests: Test[]) => {
        const found = () => [...store[name]].filter(([, data]) => tests.every(test => test(data)));
        const self = {
            where: (field: string, operator: string, limit: unknown) => query(name, [...tests, data => operator === "==" ? data[field] === limit : typeof data[field] === "string" && data[field] <= String(limit)]),
            limit: () => self,
            select: () => self,
            get: async () => ({ empty: !found().length, docs: found().map(([id]) => ({ id })) }),
            remove: () => found().forEach(([id]) => store[name].delete(id)),
        };
        return self;
    };
    const collection = (name: keyof typeof store) => ({
        doc: (id: string) => ({ name, id, get: async () => ({ exists: store[name].has(id) }) }),
        where: query(name, []).where,
    });
    type Ref = { name: keyof typeof store; id: string };
    return {
        adminDb: () => ({
            collection,
            runTransaction: (run: (tx: unknown) => Promise<unknown>) => run({
                get: async ({ name, id }: Ref) => ({ exists: store[name].has(id), data: () => store[name].get(id) }),
                delete: ({ name, id }: Ref) => void store[name].delete(id),
                update: ({ name, id }: Ref, patch: Data) => void store[name].set(id, { ...store[name].get(id), ...patch }),
            }),
        }),
    };
});

import { clearExamRuns, deleteExamRun, deleteExamRuns } from "./exam-runs";

beforeEach(() => {
    state.admin = true;
    store.exam.clear();
    store.examRunReports.clear();
    store.examGradeTables.clear();
    store.examGrades.clear();
    store.examRunReports.set("done~0", { runId: "done", finishedAt: "2026-12-26" });
    store.examRunReports.set("other~0", { runId: "other", finishedAt: "2026-12-27" });
    store.examRuns.clear();
    store.examRuns.set("done", { finishedAt: "2026-12-26" });
    store.examRuns.set("other", { finishedAt: "2026-12-27" });
    store.examRuns.set("running", { finishedAt: null });
    store.exam.set("old", { name: "Math", finishedAt: "2026-12-25" });
    store.exam.set("live", { active: true, runId: "running" });
});

it("deletes one finished run and never a running one", async () => {
    store.examGradeTables.set("done", { runId: "done" });
    store.examGradeTables.set("other", { runId: "other" });
    await deleteExamRun("done");
    expect([...store.examRuns.keys()]).toEqual(["other", "running"]);
    expect([...store.examRunReports.keys()]).toEqual(["other~0"]);
    expect([...store.examGradeTables.keys()]).toEqual(["other"]);
    await expect(deleteExamRun("running")).rejects.toThrow("running");
    expect(store.examRuns.has("running")).toBe(true);
});

it("deletes several selected runs and rejects a wrong list", async () => {
    await deleteExamRuns(["done", "other", "old", "done"]);
    expect([...store.examRuns.keys()]).toEqual(["running"]);
    expect(store.exam.get("old")).toMatchObject({ runId: "hidden" });
    await expect(deleteExamRuns([])).rejects.toThrow("Invalid");
    await expect(deleteExamRuns(["a/b"])).rejects.toThrow("Invalid");
    await expect(deleteExamRuns(Array.from({ length: 61 }, (_, i) => `id${i}`))).rejects.toThrow("Invalid");
});

it("keeps runs with grades or a table when several are deleted", async () => {
    store.examGradeTables.set("done", { runId: "done" });
    store.examGrades.set("old~a", { runId: "old", graded: true });
    store.examGrades.set("other~a", { runId: "other", graded: false });
    expect(await deleteExamRuns(["done", "other", "old"])).toBe(2);
    expect([...store.examRuns.keys()]).toEqual(["done", "running"]);
    expect(store.exam.get("old")).not.toHaveProperty("runId");
    expect(await clearExamRuns()).toBe(2);
    expect(store.examRuns.has("done")).toBe(true);
    expect(store.examGradeTables.has("done")).toBe(true);
    expect(store.examRunReports.has("done~0")).toBe(true);
});

it("unlinks the exam from its deleted run but not from a newer one", async () => {
    store.exam.set("math", { finishedAt: "2026-12-26", runId: "done" });
    store.examRuns.set("done", { finishedAt: "2026-12-26", examId: "math" });
    store.examRuns.set("other", { finishedAt: "2026-12-25", examId: "math" });
    await deleteExamRun("other");
    expect(store.exam.get("math")).toMatchObject({ runId: "done" });
    await deleteExamRun("done");
    expect(store.exam.get("math")).toMatchObject({ runId: "hidden" });
});

it("hides a run stored in the exam itself and keeps the exam", async () => {
    await deleteExamRuns(["old"]);
    expect(store.exam.get("old")).toEqual({ name: "Math", finishedAt: "2026-12-25", runId: "hidden" });
});

it("clears the history but keeps exams and the running one", async () => {
    await clearExamRuns();
    expect([...store.examRuns.keys()]).toEqual(["running"]);
    expect(store.examRunReports.size).toBe(0);
    expect(store.exam.get("old")).toMatchObject({ name: "Math", runId: "hidden" });
    expect(store.exam.get("live")).toEqual({ active: true, runId: "running" });
});

it("works only for administrators", async () => {
    state.admin = false;
    await expect(deleteExamRuns(["done"])).rejects.toThrow("Unauthorized");
    await expect(deleteExamRun("done")).rejects.toThrow("Unauthorized");
    await expect(clearExamRuns()).rejects.toThrow("Unauthorized");
    expect(store.examRuns.size).toBe(3);
});
