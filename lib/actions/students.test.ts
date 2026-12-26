import { beforeEach, expect, it, vi } from "vitest";
import { saveStudentNote, setStudentGroup } from "./students";

const { store, state } = vi.hoisted(() => ({
    store: { users: new Map<string, Record<string, unknown>>(), studentNotes: new Map<string, Record<string, unknown>>() },
    state: { session: null as { isAdmin: boolean; name: string } | null },
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("firebase-admin/firestore", () => ({ FieldValue: { serverTimestamp: () => "now", delete: () => undefined } }));
vi.mock("@/lib/auth/session", () => ({ getVerifiedSession: async () => state.session }));
vi.mock("@/lib/firebase/admin-db", () => ({
    adminDb: () => ({
        collection: (name: keyof typeof store) => ({
            doc: (id: string) => ({
                get: async () => ({ exists: store[name].has(id), data: () => store[name].get(id) }),
                set: async (data: Record<string, unknown>) => void store[name].set(id, data),
                update: async (data: Record<string, unknown>) => void store[name].set(id, { ...store[name].get(id), ...data }),
                delete: async () => void store[name].delete(id),
            }),
        }),
    }),
}));

const target = { uid: "u1", email: "a@example.com" };

beforeEach(() => {
    store.users = new Map([["u1", { email: "a@example.com", group: "101" }]]);
    store.studentNotes = new Map();
    state.session = { isAdmin: true, name: "Teacher" };
});

it("saves a trimmed note with its author and removes an empty one", async () => {
    expect(await saveStudentNote({ uid: "u1", text: "  retake  " })).toEqual({ ok: true });
    expect(store.studentNotes.get("u1")).toEqual({ text: "retake", updatedAt: "now", updatedBy: "Teacher" });
    expect(await saveStudentNote({ uid: "u1", text: " " })).toEqual({ ok: true });
    expect(store.studentNotes.has("u1")).toBe(false);
});

it("rejects a note that is too long or for an unknown student", async () => {
    expect(await saveStudentNote({ uid: "u1", text: "x".repeat(2001) })).toEqual({ ok: false, reason: "bad_request" });
    expect(await saveStudentNote({ uid: "a/b", text: "x" })).toEqual({ ok: false, reason: "bad_request" });
    expect(await saveStudentNote({ uid: "nobody", text: "x" })).toEqual({ ok: false, reason: "not_found" });
    expect(store.studentNotes.size).toBe(0);
});

it("changes the group and checks the email", async () => {
    expect(await setStudentGroup({ ...target, group: " 102 " })).toEqual({ ok: true });
    expect(store.users.get("u1")?.group).toBe("102");
    expect(await setStudentGroup({ ...target, email: "b@example.com", group: "103" })).toEqual({ ok: false, reason: "email_mismatch" });
    expect(await setStudentGroup({ ...target, group: "x".repeat(101) })).toEqual({ ok: false, reason: "bad_request" });
    expect(store.users.get("u1")?.group).toBe("102");
});

it("does nothing for a student account", async () => {
    state.session = { isAdmin: false, name: "Student" };
    expect(await saveStudentNote({ uid: "u1", text: "x" })).toEqual({ ok: false, reason: "unauthorized" });
    expect(await setStudentGroup({ ...target, group: "x" })).toEqual({ ok: false, reason: "unauthorized" });
    expect(store.studentNotes.size).toBe(0);
    expect(store.users.get("u1")?.group).toBe("101");
});
