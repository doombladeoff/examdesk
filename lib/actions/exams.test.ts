import { beforeEach, expect, it, vi } from "vitest";

type Data = Record<string, unknown>;
const { exams, state } = vi.hoisted(() => ({
    exams: new Map<string, Record<string, unknown>>(),
    state: { students: 0, admin: true },
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("firebase-admin/firestore", () => ({ FieldValue: { serverTimestamp: () => "now" } }));
vi.mock("@/lib/auth", () => ({
    assertAdmin: async () => {
        if (!state.admin) throw new Error("Unauthorized");
    },
}));
vi.mock("@/lib/exams", () => ({
    forgetLiveExam: () => {},
    studentKey: (email: string) => email,
    examStudents: () => ({ limit: () => ({ get: async () => ({ empty: state.students === 0 }) }) }),
}));
vi.mock("@/lib/firebase/admin-db", () => ({
    adminDb: () => {
        const doc = (id: string) => ({
            get: async () => ({ data: () => exams.get(id) }),
            update: (patch: Data) => void exams.set(id, { ...exams.get(id), ...patch }),
        });
        type Ref = ReturnType<typeof doc>;
        return {
            collection: () => ({ doc, add: async (data: Data) => void exams.set("copy", data) }),
            runTransaction: (run: (tx: unknown) => Promise<void>) =>
                run({ get: (ref: Ref) => ref.get(), update: (ref: Ref, patch: Data) => ref.update(patch) }),
        };
    },
}));

import { copyExam, setExamStatus } from "./exams";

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
