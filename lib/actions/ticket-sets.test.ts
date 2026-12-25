import { beforeEach, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ admin: true, tickets: 34 as number | null, sets: new Map<string, Record<string, unknown>>() }));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("firebase-admin/firestore", () => ({ FieldValue: { serverTimestamp: () => "now" } }));
vi.mock("@/lib/auth/guards", () => ({
    assertAdmin: async () => {
        if (!state.admin) throw new Error("Unauthorized");
    },
}));
vi.mock("@/lib/actions/exams", () => ({ countTickets: async () => state.tickets }));
vi.mock("@/lib/firebase/batch", () => ({
    writeInBatches: async (_db: unknown, items: string[], write: (batch: unknown, id: string) => void) => {
        for (const id of items) write({ delete: (ref: { id: string }) => state.sets.delete(ref.id) }, id);
    },
}));
vi.mock("@/lib/firebase/admin-db", () => ({
    adminDb: () => ({
        collection: () => ({
            add: async (data: Record<string, unknown>) => void state.sets.set("created", data),
            doc: (id: string) => ({
                id,
                update: async (data: Record<string, unknown>) => {
                    if (!state.sets.has(id)) throw new Error("NOT_FOUND");
                    state.sets.set(id, { ...state.sets.get(id), ...data });
                },
            }),
        }),
    }),
}));

import { deleteTicketSets, saveTicketSet } from "./ticket-sets";

const url = "https://drive.google.com/file/d/1234567890abcdefghij/view";

beforeEach(() => {
    state.admin = true;
    state.tickets = 34;
    state.sets = new Map(["a", "b", "c"].map(id => [id, { name: id, url, tickets: 1, createdAt: "before" }]));
});

it("creates a set with a counted number of tickets", async () => {
    await saveTicketSet(null, "  Math  ", ` ${url} `);
    expect(state.sets.get("created")).toMatchObject({ name: "Math", url, tickets: 34, createdAt: "now" });
});

it("changes the link, recounts the tickets and keeps the creation date", async () => {
    state.tickets = null;
    await saveTicketSet("a", "Physics", url.replace("1234", "9999"));
    expect(state.sets.get("a")).toMatchObject({ name: "Physics", url: url.replace("1234", "9999"), tickets: null, createdAt: "before" });
});

it("does not bring back a set deleted elsewhere", async () => {
    await expect(saveTicketSet("gone", "Physics", url)).rejects.toThrow();
    expect(state.sets.has("gone")).toBe(false);
});

it("deletes only the selected sets", async () => {
    await deleteTicketSets(["a", "c", "a"]);
    expect([...state.sets.keys()]).toEqual(["b"]);
});

it("rejects bad input and people who are not administrators", async () => {
    await expect(saveTicketSet(null, " ", url)).rejects.toThrow("Invalid");
    await expect(saveTicketSet(null, "Math", "not a link")).rejects.toThrow("Invalid");
    await expect(saveTicketSet("a/b", "Math", url)).rejects.toThrow("Invalid");
    for (const ids of [[], ["a/b"], ["a", ""]]) await expect(deleteTicketSets(ids)).rejects.toThrow("Invalid");
    state.admin = false;
    await expect(saveTicketSet(null, "Math", url)).rejects.toThrow("Unauthorized");
    await expect(deleteTicketSets(["a"])).rejects.toThrow("Unauthorized");
    expect(state.sets.size).toBe(3);
});
