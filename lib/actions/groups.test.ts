import { beforeEach, expect, it, vi } from "vitest";

type Doc = Record<string, unknown>;
const state = vi.hoisted(() => ({ admin: true, groups: new Map<string, Record<string, unknown>>() }));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("firebase-admin/firestore", () => ({ FieldValue: { serverTimestamp: () => "now" } }));
vi.mock("@/lib/auth/guards", () => ({
    assertAdmin: async () => {
        if (!state.admin) throw new Error("Unauthorized");
    },
}));
vi.mock("@/lib/firebase/admin-db", () => {
    let next = 0;
    const doc = (id = `new${++next}`) => ({ id, delete: async () => void state.groups.delete(id) });
    const collection = {
        doc,
        where: (_field: string, _op: string, name: string) => ({
            limit: () => ({ docs: [...state.groups].filter(([, data]) => data.name === name).map(([id]) => ({ ref: doc(id) })) }),
        }),
    };
    return {
        adminDb: () => ({
            collection: () => collection,
            runTransaction: (run: (tx: unknown) => Promise<void>) => run({
                get: async (query: unknown) => query,
                set: (ref: { id: string }, data: Doc) => state.groups.set(ref.id, { ...state.groups.get(ref.id), ...data }),
            }),
        }),
    };
});

import { deleteGroup, importGroups } from "./groups";

const students = [{ name: " A ", email: "A@x.com " }];

beforeEach(() => {
    state.admin = true;
    state.groups = new Map([["old", { name: "G1", students: [{ name: "Z", email: "z@x.com" }], createdAt: "before" }]]);
});

it("creates a new group", async () => {
    await importGroups([{ name: " G2 ", students }]);
    expect(state.groups.size).toBe(2);
    expect([...state.groups.values()][1]).toMatchObject({ name: "G2", students: [{ name: "A", email: "a@x.com" }], createdAt: "now" });
});

it("replaces the list of a group with the same name", async () => {
    await importGroups([{ name: "G1", students }]);
    expect([...state.groups]).toEqual([["old", { name: "G1", students: [{ name: "A", email: "a@x.com" }], createdAt: "before", updatedAt: "now" }]]);
});

it("keeps the original group of a student", async () => {
    await importGroups([{ name: "G1, G2", students: [{ name: "A", email: "a@x.com", group: " G2 " }, { name: "B", email: "b@x.com" }] }]);
    expect([...state.groups.values()][1].students).toEqual([{ name: "A", email: "a@x.com", group: "G2" }, { name: "B", email: "b@x.com" }]);
});

it("deletes a group", async () => {
    await deleteGroup("old");
    expect(state.groups.size).toBe(0);
});

it("rejects bad input and people who are not administrators", async () => {
    for (const bad of [[], [{ name: " ", students }], [{ name: "G", students: [] }], [{ name: "G", students }, { name: "G ", students }]]) {
        await expect(importGroups(bad)).rejects.toThrow("Invalid");
    }
    await expect(deleteGroup("a/b")).rejects.toThrow("Invalid");
    state.admin = false;
    await expect(importGroups([{ name: "G", students }])).rejects.toThrow("Unauthorized");
    await expect(deleteGroup("old")).rejects.toThrow("Unauthorized");
    expect(state.groups.size).toBe(1);
});
