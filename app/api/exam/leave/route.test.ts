import { beforeEach, expect, it, vi } from "vitest";

type Data = Record<string, unknown>;
const { store, state } = vi.hoisted(() => ({
    store: new Map<string, Record<string, unknown>>(),
    state: { session: null as null | Record<string, unknown>, active: true },
}));

vi.mock("firebase-admin/firestore", () => ({ FieldValue: { serverTimestamp: () => "now" } }));
vi.mock("@/utils/tracking/leave-tracking", () => ({ LEAVE_TRACKING_ENABLED: true }));
vi.mock("@/lib/tracking/leave-events", () => ({ LEAVE_COLLECTION: "leaveEvents" }));
vi.mock("@/lib/auth/session", () => ({ getSession: async () => state.session, verifiedEmail: () => "a@example.com" }));
vi.mock("@/lib/exams/exams", () => ({
    findExamStudent: async (id: string) => id === "exam"
        ? { exam: { id, name: "Math", active: state.active }, student: { id: "s", name: "A", email: "a@example.com", ticketNumber: 1 } }
        : null,
}));
vi.mock("@/lib/firebase/admin-db", () => ({
    adminDb: () => {
        const doc = (id: string) => ({
            id,
            get: async () => ({ data: () => store.get(id) }),
            create: async (data: Data) => {
                if (store.has(id)) throw Object.assign(new Error("exists"), { code: 6 });
                store.set(id, data);
            },
            update: async (patch: Data) => void store.set(id, { ...store.get(id), ...patch }),
        });
        type Ref = ReturnType<typeof doc>;
        return {
            collection: () => ({ doc }),
            runTransaction: (run: (tx: unknown) => Promise<void>) =>
                run({ get: (ref: Ref) => ref.get(), update: (ref: Ref, patch: Data) => void ref.update(patch) }),
        };
    },
}));

import { PATCH, POST } from "./route";

const send = (handler: typeof POST, body: object) => handler(new Request("https://localhost/api/exam/leave", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
}));
const leave = async () => ((await (await send(POST, { reason: "hidden", examId: "exam" })).json()) as { id: string }).id;

beforeEach(() => {
    vi.useFakeTimers({ now: 1_800_000_000_000 });
    store.clear();
    state.session = { uid: "u1", isAdmin: false };
    state.active = true;
});

it("records a leave and then the return, once", async () => {
    const id = await leave();
    expect(store.get(id)).toMatchObject({ uid: "u1", reason: "hidden", at: "now", returnedAt: null });
    expect((await send(PATCH, { id, examId: "exam" })).status).toBe(204);
    expect(store.get(id)).toMatchObject({ returnedAt: "now" });

    store.set(id, { ...store.get(id), returnedAt: "earlier" });
    await send(PATCH, { id, examId: "exam" });
    expect(store.get(id)).toMatchObject({ returnedAt: "earlier" });
});

it("continues the same record when the student leaves again right away", async () => {
    const id = await leave();
    await send(PATCH, { id, examId: "exam" });
    expect(await leave()).toBe(id);
    expect(store.get(id)).toMatchObject({ returnedAt: null });
});

it("does not touch records of another student, deleted records or old ones", async () => {
    store.set("u2_exam_1", { returnedAt: null });
    expect((await send(PATCH, { id: "u2_exam_1", examId: "exam" })).status).toBe(400);
    expect(store.get("u2_exam_1")).toEqual({ returnedAt: null });

    await send(PATCH, { id: "u1_exam_1", examId: "exam" });
    expect(store.has("u1_exam_1")).toBe(false);

    store.set("u1_exam_2", { reason: "blur" });
    await send(PATCH, { id: "u1_exam_2", examId: "exam" });
    expect(store.get("u1_exam_2")).toEqual({ reason: "blur" });
});

it("refuses strangers, administrators and finished exams", async () => {
    const id = await leave();
    state.active = false;
    expect((await send(PATCH, { id, examId: "exam" })).status).toBe(403);
    expect(store.get(id)).toMatchObject({ returnedAt: null });
    state.session = null;
    expect((await send(POST, { reason: "hidden", examId: "exam" })).status).toBe(401);
    state.session = { uid: "admin", isAdmin: true };
    expect((await send(POST, { reason: "hidden", examId: "exam" })).status).toBe(204);
    expect(store.size).toBe(1);
});
