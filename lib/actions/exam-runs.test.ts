import { beforeEach, expect, it, vi } from "vitest";

type Data = Record<string, unknown>;
const { store, state } = vi.hoisted(() => ({
    store: { examRunReports: new Map<string, Record<string, unknown>>(), examGradeTables: new Map<string, Record<string, unknown>>(), exam: new Map<string, Record<string, unknown>>(), examRuns: new Map<string, Record<string, unknown>>() },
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
vi.mock("@/lib/firebase/batch", () => ({
    writeInBatches: async () => {},
    deleteByQuery: async (_db: unknown, remove: () => void) => remove(),
}));
vi.mock("@/lib/firebase/admin-db", () => {
    const collection = (name: keyof typeof store) => ({
        doc: (id: string) => ({ name, id }),
        where: (field: string, operator: string, limit: string) => () => {
            for (const [id, data] of store[name]) if (typeof data[field] === "string" && (operator === "==" ? data[field] === limit : data[field] <= limit)) store[name].delete(id);
        },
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

import { clearExamRuns, deleteExamRuns } from "./exam-runs";

beforeEach(() => {
    state.admin = true;
    store.exam.clear();
    store.examRunReports.clear();
    store.examGradeTables.clear();
    store.examGradeTables.set("done", { runId: "done", savedAt: "2026-12-26" });
    store.examGradeTables.set("other", { runId: "other", savedAt: "2026-12-27" });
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
    await deleteExamRuns(["done"]);
    expect([...store.examRuns.keys()]).toEqual(["other", "running"]);
    expect([...store.examRunReports.keys()]).toEqual(["other~0"]);
    expect([...store.examGradeTables.keys()]).toEqual(["other"]);
    await expect(deleteExamRuns(["running"])).rejects.toThrow("running");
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

it("hides a run stored in the exam itself and keeps the exam", async () => {
    await deleteExamRuns(["old"]);
    expect(store.exam.get("old")).toEqual({ name: "Math", finishedAt: "2026-12-25", runId: "hidden" });
});

it("clears the history but keeps exams and the running one", async () => {
    await clearExamRuns();
    expect([...store.examRuns.keys()]).toEqual(["running"]);
    expect(store.examRunReports.size).toBe(0);
    expect(store.examGradeTables.size).toBe(0);
    expect(store.exam.get("old")).toMatchObject({ name: "Math", runId: "hidden" });
    expect(store.exam.get("live")).toEqual({ active: true, runId: "running" });
});

it("works only for administrators", async () => {
    state.admin = false;
    await expect(deleteExamRuns(["done"])).rejects.toThrow("Unauthorized");
    await expect(clearExamRuns()).rejects.toThrow("Unauthorized");
    expect(store.examRuns.size).toBe(3);
});
