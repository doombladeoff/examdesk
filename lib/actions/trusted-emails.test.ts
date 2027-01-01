import { beforeEach, expect, it, vi } from "vitest";

type User = { uid: string; customClaims?: Record<string, unknown> };
const state = vi.hoisted(() => ({ admin: true, emails: new Set<string>(), users: new Map<string, unknown>(), broken: false, closed: [] as string[] }));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("firebase-admin/firestore", () => ({ FieldValue: { serverTimestamp: () => "now" } }));
vi.mock("@/lib/auth/guards", () => ({
    assertAdmin: async () => {
        if (!state.admin) throw new Error("Unauthorized");
        return { uid: "admin" };
    },
}));
vi.mock("@/lib/firebase/admin-auth", () => ({
    adminAuth: () => ({
        getUserByEmail: async (email: string) => {
            if (state.broken) throw new Error("offline");
            const user = state.users.get(email);
            if (!user) throw Object.assign(new Error(), { code: "auth/user-not-found" });
            return user;
        },
        listUsers: async (_limit: number, token?: string) => {
            if (state.broken) throw new Error("offline");
            // По одному на страницу: так видно, что читаются все страницы
            const all = [...state.users].map(([email, user]) => ({ email, ...user as User }));
            const at = Number(token ?? 0);
            return { users: all.slice(at, at + 1), pageToken: at + 1 < all.length ? String(at + 1) : undefined };
        },
        revokeRefreshTokens: async (uid: string) => void state.closed.push(uid),
        setCustomUserClaims: async (uid: string, customClaims: unknown) => {
            for (const user of state.users.values() as Iterable<User>) if (user.uid === uid) Object.assign(user, { customClaims });
        },
    }),
}));
vi.mock("@/lib/firebase/admin-db", () => ({
    adminDb: () => ({
        getAll: async (...refs: { get: () => unknown }[]) => Promise.all(refs.map(ref => ref.get())),
        collection: () => ({
            get: async () => ({ docs: [...state.emails].map(id => ({ id })) }),
            doc: (id: string) => ({
                get: async () => ({ exists: state.emails.has(id) }),
                create: async () => {
                    if (state.emails.has(id)) throw Object.assign(new Error(), { code: 6 });
                    state.emails.add(id);
                },
                delete: async () => void state.emails.delete(id),
            }),
        }),
    }),
}));

import { isTrustedEmail } from "@/lib/access/trusted-emails";
import { addTrustedEmail, removeTrustedEmail } from "./trusted-emails";

beforeEach(() => {
    state.admin = true;
    state.broken = false;
    state.closed = [];
    state.emails = new Set(["old@gmail.com"]);
    state.users = new Map();
});

it("allows an email before the account exists", async () => {
    expect(await addTrustedEmail("  New@Gmail.com ")).toBeNull();
    expect(await isTrustedEmail("NEW@gmail.com")).toBe(true);
    expect(await isTrustedEmail("other@gmail.com")).toBe(false);
});

it("explains why an email is not added", async () => {
    expect(await addTrustedEmail("nonsense")).toBe("invalid");
    expect(await addTrustedEmail("a/b@gmail.com")).toBe("invalid");
    expect(await addTrustedEmail("student@nure.ua")).toBe("university");
    expect(await addTrustedEmail("old@gmail.com")).toBe("exists");
    for (const value of [undefined, "", "a/b@c.d"]) expect(await isTrustedEmail(value)).toBe(false);
});

it("removes the email together with the old mark and keeps other rights", async () => {
    state.users.set("old@gmail.com", { uid: "u", customClaims: { trusted: true, admin: true } });
    await removeTrustedEmail("old@gmail.com");
    expect(state.emails.size).toBe(0);
    expect(state.users.get("old@gmail.com")).toEqual({ uid: "u", customClaims: { admin: true } });
    expect(state.closed).toEqual([]);
});

it("closes the open sessions of a person who loses access", async () => {
    state.users.set("old@gmail.com", { uid: "u" });
    await removeTrustedEmail("old@gmail.com");
    expect(state.closed).toEqual(["u"]);
});

it("removes an email nobody has used and keeps it when the account cannot be read", async () => {
    await removeTrustedEmail("old@gmail.com");
    expect(state.emails.size).toBe(0);
    state.emails.add("old@gmail.com");
    state.broken = true;
    await expect(removeTrustedEmail("old@gmail.com")).rejects.toThrow("offline");
    expect(state.emails.size).toBe(1);
});

it("lets in everyone from an allowed domain, but not from its subdomains", async () => {
    expect(await addTrustedEmail("Khnu.ua")).toBeNull();
    expect([...state.emails]).toContain("@khnu.ua");
    expect(await isTrustedEmail("Anyone@khnu.ua")).toBe(true);
    for (const email of ["a@student.khnu.ua", "a@mykhnu.ua", "khnu.ua@gmail.com", "@khnu.ua"]) expect(await isTrustedEmail(email)).toBe(false);
});

it("refuses a domain open to everyone and what is allowed already", async () => {
    expect(await addTrustedEmail("@gmail.com")).toBe("public");
    expect(await addTrustedEmail("nure.ua")).toBe("university");
    await addTrustedEmail("@khnu.ua");
    expect(await addTrustedEmail("khnu.ua")).toBe("exists");
    expect(await addTrustedEmail("a@khnu.ua")).toBe("covered");
});

it("closes the sessions only of those who came in through the removed domain", async () => {
    state.emails = new Set(["@khnu.ua", "own@khnu.ua"]);
    state.users = new Map<string, User>([
        ["teacher@khnu.ua", { uid: "teacher", customClaims: { admin: true } }],
        ["first@khnu.ua", { uid: "first" }],
        ["own@khnu.ua", { uid: "own" }],
        ["marked@khnu.ua", { uid: "marked", customClaims: { trusted: true } }],
        ["other@student.khnu.ua", { uid: "other" }],
        ["last@khnu.ua", { uid: "last" }],
    ]);
    await removeTrustedEmail("@khnu.ua");
    expect(state.closed.sort()).toEqual(["first", "last"]);
    expect([...state.emails]).toEqual(["own@khnu.ua"]);
});

it("keeps the domain on the list when the accounts cannot be read", async () => {
    state.emails = new Set(["@khnu.ua"]);
    state.broken = true;
    await expect(removeTrustedEmail("@khnu.ua")).rejects.toThrow("offline");
    expect(state.emails.size).toBe(1);
});

it("keeps the session of a person whose domain is still allowed", async () => {
    state.emails = new Set(["@khnu.ua", "a@khnu.ua"]);
    state.users.set("a@khnu.ua", { uid: "u" });
    await removeTrustedEmail("a@khnu.ua");
    expect(state.closed).toEqual([]);
    expect([...state.emails]).toEqual(["@khnu.ua"]);
});

it("is closed to everyone but administrators", async () => {
    state.admin = false;
    await expect(addTrustedEmail("new@gmail.com")).rejects.toThrow("Unauthorized");
    await expect(removeTrustedEmail("old@gmail.com")).rejects.toThrow("Unauthorized");
    expect([...state.emails]).toEqual(["old@gmail.com"]);
});
