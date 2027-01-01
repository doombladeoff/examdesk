import { beforeEach, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ cookie: "valid" as string | undefined, code: null as string | null }));

vi.mock("server-only", () => ({}));
vi.mock("react", () => ({ cache: (fn: unknown) => fn }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => state.cookie && { value: state.cookie } }) }));
vi.mock("@/lib/firebase/admin-auth", () => ({
    adminAuth: () => ({
        verifySessionCookie: async (cookie: string, checkRevoked = false) => {
            if (cookie !== "valid") throw Object.assign(new Error(), { code: "auth/argument-error" });
            if (checkRevoked && state.code) throw Object.assign(new Error(), { code: state.code });
            return { uid: "u", email: "a@nure.ua", email_verified: true };
        },
    }),
}));

import { getCookieSession, getSession, getVerifiedSession } from "./session";

beforeEach(() => {
    state.cookie = "valid";
    state.code = null;
});

it("accepts an open session everywhere", async () => {
    for (const read of [getCookieSession, getSession, getVerifiedSession]) expect(await read()).toMatchObject({ uid: "u", isAdmin: false });
});

it("closes a session that was ended, and one whose account is gone", async () => {
    for (const code of ["auth/session-cookie-revoked", "auth/user-disabled", "auth/user-not-found"]) {
        state.code = code;
        expect(await getSession()).toBeNull();
        expect(await getVerifiedSession()).toBeNull();
    }
});

it("keeps students signed in while Firebase does not answer, but not the administration", async () => {
    state.code = "auth/network-request-failed";
    expect(await getSession()).toMatchObject({ uid: "u" });
    expect(await getVerifiedSession()).toBeNull();
});

it("refuses a missing or a forged cookie", async () => {
    for (const cookie of [undefined, "forged"]) {
        state.cookie = cookie;
        state.code = "auth/network-request-failed";
        for (const read of [getCookieSession, getSession, getVerifiedSession]) expect(await read()).toBeNull();
    }
});
