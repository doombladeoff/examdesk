import { beforeEach, expect, it, vi } from "vitest";

type Data = Record<string, unknown>;
const { exams, state } = vi.hoisted(() => ({
    exams: new Map<string, Record<string, unknown>>(),
    state: { students: 0, admin: true },
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("firebase-admin/firestore", () => ({ FieldValue: { serverTimestamp: () => "now" } }));
vi.mock("@/lib/auth/guards", () => ({
    assertAdmin: async () => {
        if (!state.admin) throw new Error("Unauthorized");
    },
}));
vi.mock("@/lib/exams/exams", async importOriginal => ({
    ...await importOriginal<typeof import("@/lib/exams/exams")>(),
    forgetLiveExam: () => {},
    studentKey: (email: string) => email,
    examStudents: () => ({ limit: () => ({ get: async () => ({ empty: state.students === 0 }) }) }),
}));
vi.mock("@/lib/firebase/batch", () => ({
    writeInBatches: async () => {},
    deleteByQuery: async () => {
        state.students = 0;
    },
}));
vi.mock("@/lib/firebase/admin-db", () => ({
    adminDb: () => {
        const doc = (id: string) => ({
            get: async () => ({ exists: exams.has(id), data: () => exams.get(id) }),
            delete: async () => void exams.delete(id),
            collection: () => ({}),
            update: (patch: Data) => void exams.set(id, { ...exams.get(id), ...patch }),
        });
        type Ref = ReturnType<typeof doc>;
        return {
            collection: () => ({ doc, add: async (data: Data) => void exams.set("copy", data) }),
            runTransaction: (run: (tx: unknown) => Promise<unknown>) =>
                run({ get: (ref: Ref) => ref.get(), update: (ref: Ref, patch: Data) => ref.update(patch) }),
        };
    },
}));

import { archiveExam, copyExam, deleteExam, restoreExam, setExamStatus } from "./exams";

const ticketUrl = "https://drive.google.com/file/d/abc/view";

beforeEach(() => {
    exams.clear();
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

    await restoreExam("source");
    expect(exams.get("source")).toMatchObject({ archived: false, archivedAt: null, active: false });
    await setExamStatus("source", true);
    expect(exams.get("source")).toMatchObject({ active: true });
});

it("deletes for good only from the archive", async () => {
    state.students = 3;
    await expect(deleteExam("source")).rejects.toThrow("not archived");
    expect(exams.has("source")).toBe(true);
    expect(state.students).toBe(3);
    await archiveExam("source");
    await deleteExam("source");
    expect(exams.has("source")).toBe(false);
    expect(state.students).toBe(0);
});

it("can repeat an interrupted deletion but not restore the exam", async () => {
    exams.set("source", { ...exams.get("source"), deleting: true });
    await expect(restoreExam("source")).rejects.toThrow();
    await deleteExam("source");
    expect(exams.has("source")).toBe(false);
});

it("archives, restores and deletes only for administrators", async () => {
    state.admin = false;
    for (const action of [archiveExam, restoreExam, deleteExam]) await expect(action("source")).rejects.toThrow("Unauthorized");
    expect(exams.get("source")).toMatchObject({ active: true });
});
