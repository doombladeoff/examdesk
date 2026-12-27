import { beforeEach, expect, it, vi } from "vitest";

type Data = Record<string, unknown>;
const { store, state } = vi.hoisted(() => ({ store: new Map<string, Record<string, unknown>>(), state: { writes: 0 } }));

vi.mock("server-only", () => ({}));
vi.mock("firebase-admin/firestore", () => ({ FieldValue: { serverTimestamp: () => `t${state.writes}` }, Timestamp: {} }));
vi.mock("@/lib/exams/exams", () => ({ studentKey: (email: string) => email }));
vi.mock("@/lib/firebase/admin-db", () => ({
    adminDb: () => ({
        collection: () => ({ doc: () => ({ collection: () => ({ doc: (id: string) => id }) }) }),
        runTransaction: (run: (tx: unknown) => Promise<void>) => run({
            get: async (id: string) => ({ data: () => store.get(id) }),
            set: (id: string, data: Data) => {
                state.writes++;
                store.set(id, data);
            },
        }),
    }),
}));

import { recordActivity } from "./exam-activity";

const exam = { id: "exam", runId: "run1" };

beforeEach(() => {
    store.clear();
    state.writes = 0;
});

it("records the first entry and the first opening once", async () => {
    await recordActivity(exam, "a@example.com", "enter");
    await recordActivity(exam, "a@example.com", "enter");
    expect(store.get("a@example.com")).toMatchObject({ runId: "run1", enteredAt: "t0", openedAt: null });
    await recordActivity(exam, "a@example.com", "open");
    await recordActivity(exam, "a@example.com", "open");
    expect(store.get("a@example.com")).toMatchObject({ enteredAt: "t0", openedAt: "t1" });
    expect(state.writes).toBe(2);
});

it("starts over when the exam is started again", async () => {
    await recordActivity(exam, "a@example.com", "open");
    await recordActivity({ ...exam, runId: "run2" }, "a@example.com", "enter");
    expect(store.get("a@example.com")).toMatchObject({ runId: "run2", enteredAt: "t1", openedAt: null });
});
