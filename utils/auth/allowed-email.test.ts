import { expect, it } from "vitest";
import { canSignIn } from "./allowed-email";

const verified = (email: string, claims = {}) => canSignIn({ email, email_verified: true, ...claims });

it("lets in a verified university email", () => {
    expect(verified("student@nure.ua")).toBe(true);
    expect(verified("Student@NURE.UA")).toBe(true);
    expect(canSignIn({ email: "student@nure.ua", email_verified: false })).toBe(false);
});

it("refuses other domains, also the ones that look alike", () => {
    for (const email of ["a@gmail.com", "a@fakenure.ua", "a@nure.ua.com", "a@mail.nure.ua", "nure.ua@gmail.com"]) {
        expect(verified(email)).toBe(false);
    }
    expect(canSignIn({})).toBe(false);
});

it("lets in a marked account with any verified email", () => {
    expect(verified("a@gmail.com", { admin: true })).toBe(true);
    expect(verified("a@gmail.com", { trusted: true })).toBe(true);
    expect(verified("a@gmail.com", { trusted: "yes" })).toBe(false);
    expect(canSignIn({ email: "a@gmail.com", email_verified: false, trusted: true })).toBe(false);
});
