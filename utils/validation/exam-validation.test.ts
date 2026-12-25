import { describe, expect, it } from "vitest";
import type { Answer } from "@/types/answer";
import { findStudentRowError, isExamId, normalizeEmail } from "./exam-validation";

const row = (patch: Partial<Answer> = {}): Answer => ({ name: "A", email: "a@example.com", group: "", choice: "", ticketNumber: 1, ...patch });

describe("findStudentRowError", () => {
    it("accepts valid rows, including rows without an email or a ticket", () => {
        expect(findStudentRowError([row(), row({ email: "" }), row({ email: "", ticketNumber: null })])).toBeNull();
    });

    it("points at the row with the problem", () => {
        expect(findStudentRowError([row(), row({ email: "broken" })])).toEqual({ index: 1, reason: "email" });
        expect(findStudentRowError([row({ email: "a/b@example.com" })])).toEqual({ index: 0, reason: "email" });
        expect(findStudentRowError([row(), row({ email: " A@Example.com " })])).toEqual({ index: 1, reason: "duplicate" });
        expect(findStudentRowError([row({ name: "x".repeat(201) })])).toEqual({ index: 0, reason: "name" });
    });

    it.each([0, -1, 1.5, Number.NaN])("rejects ticket number %s", (ticketNumber) => {
        expect(findStudentRowError([row({ ticketNumber })])).toEqual({ index: 0, reason: "ticket" });
    });
});

it("normalizes emails and checks exam ids", () => {
    expect(normalizeEmail("  Me@Example.COM ")).toBe("me@example.com");
    expect(normalizeEmail(null)).toBe("");
    expect(isExamId("abc_-9")).toBe(true);
    expect(isExamId("a/b")).toBe(false);
    expect(isExamId("")).toBe(false);
});
