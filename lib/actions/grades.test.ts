import { beforeEach, expect, it, vi } from "vitest";

type Data = Record<string, unknown>;
const { store, state } = vi.hoisted(() => ({
    store: new Map<string, Record<string, unknown>>(),
    state: { admin: true, uid: "olena" },
}));

vi.mock("server-only", () => ({}));
vi.mock("firebase-admin/firestore", () => ({ FieldValue: { serverTimestamp: () => "now" }, Timestamp: { now: () => "now" } }));
vi.mock("@/lib/auth/guards", () => ({
    assertAdmin: async () => {
        if (!state.admin) throw new Error("Unauthorized");
        return { uid: state.uid, name: state.uid, email: `${state.uid}@example.com`, isAdmin: true };
    },
}));
vi.mock("@/lib/firebase/admin-db", () => {
    const doc = (path: string) => ({
        path,
        get: async () => ({ data: () => store.get(path) }),
        update: (patch: Data) => void store.set(path, { ...store.get(path), ...patch }),
    });
    type Ref = ReturnType<typeof doc>;
    const query = (name: string, filters: [string, unknown][] = []) => ({
        doc: (id: string) => doc(`${name}/${id}`),
        where: (field: string, _op: string, value: unknown) => query(name, [...filters, [field, value]]),
        get: async () => ({
            docs: [...store].filter(([path, data]) => path.startsWith(`${name}/`) && filters.every(([field, value]) => data[field] === value))
                .map(([path, data]) => ({ id: path, ref: doc(path), data: () => data })),
        }),
    });
    return {
        adminDb: () => ({
            collection: (name: string) => query(name),
            batch: () => ({ update: (ref: Ref, patch: Data) => ref.update(patch), commit: async () => {} }),
            runTransaction: (run: (tx: unknown) => Promise<unknown>) => run({
                get: (ref: Ref) => ref.get(),
                set: (ref: Ref, data: Data) => void store.set(ref.path, data),
                update: (ref: Ref, patch: Data) => ref.update(patch),
            }),
        }),
    };
});

import { listStudentGrades } from "@/lib/grades/grades";
import { publishGrades, saveGrade, setGradePublished } from "./grades";

const run = { runId: "run1", examId: "math" };
const seen = async (email: string) => (await listStudentGrades(email, { publishedOnly: true })).map(({ examName, value }) => [examName, value]);

beforeEach(() => {
    store.clear();
    store.set("examRuns/run1", { examId: "math", name: "Math", startedAt: "then", finishedAt: null });
    Object.assign(state, { admin: true, uid: "olena" });
});

it("saves a grade while the exam is running and hides it from the student", async () => {
    expect(await saveGrade(run, " Anna@Example.com ", 0, null)).toEqual({ ok: true, grade: { email: "anna@example.com", value: 0, published: false } });
    expect(await seen("anna@example.com")).toEqual([]);
    await setGradePublished(run, "anna@example.com", true);
    expect(await seen("ANNA@example.com")).toEqual([["Math", 0]]);
    // Исправленную оценку студент видит сразу
    await saveGrade(run, "anna@example.com", 90, 0);
    expect(await seen("anna@example.com")).toEqual([["Math", 90]]);
});

it("does not overwrite a grade that another teacher has changed", async () => {
    await saveGrade(run, "anna@example.com", 80, null);
    state.uid = "maksym";
    expect(await saveGrade(run, "anna@example.com", 70, null)).toMatchObject({ ok: false, by: "olena", grade: { value: 80 } });
    // Повтор той же оценки не конфликт
    expect(await saveGrade(run, "anna@example.com", 80, null)).toMatchObject({ ok: true });
    await saveGrade(run, "anna@example.com", 70, 80);
    const saved = [...store.values()].find(data => data.email === "anna@example.com");
    expect(saved).toMatchObject({ value: 70, updatedBy: { uid: "maksym" }, history: [{ value: 80, by: { uid: "olena" } }, { value: 70 }] });
});

it("shows all grades at once, and a removed grade has to be shown again", async () => {
    for (const [email, value] of [["a@example.com", 60], ["b@example.com", 75]] as const) await saveGrade(run, email, value, null);
    await saveGrade(run, "b@example.com", null, 75);
    expect(await publishGrades(run)).toEqual([{ email: "a@example.com", value: 60, published: true }]);
    await saveGrade(run, "a@example.com", null, 60);
    expect(await seen("a@example.com")).toEqual([]);
    await saveGrade(run, "a@example.com", 65, null);
    expect(await seen("a@example.com")).toEqual([]);
    await expect(setGradePublished(run, "b@example.com", true)).rejects.toThrow("not found");
});

it("keeps grading after the history was cleared, but not for an unknown run", async () => {
    store.clear();
    store.set("exam/math", { name: "Math", runId: "run1", startedAt: "then" });
    expect(await saveGrade(run, "a@example.com", 50, null)).toMatchObject({ ok: true });
    await expect(saveGrade({ runId: "other", examId: "math" }, "a@example.com", 50, null)).rejects.toThrow("Run not found");
});

it("accepts only whole grades from 0 to 100, an email and an administrator", async () => {
    for (const value of [101, -1, 8.5, NaN, "9" as unknown as number]) await expect(saveGrade(run, "a@example.com", value, null)).rejects.toThrow("Invalid grade");
    await expect(saveGrade(run, "", 50, null)).rejects.toThrow("Invalid email");
    state.admin = false;
    await expect(saveGrade(run, "a@example.com", 50, null)).rejects.toThrow("Unauthorized");
    await expect(setGradePublished(run, "a@example.com", true)).rejects.toThrow("Unauthorized");
    await expect(publishGrades(run)).rejects.toThrow("Unauthorized");
    expect(store.size).toBe(1);
});
