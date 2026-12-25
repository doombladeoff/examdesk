import { expect, it } from "vitest";
import { summarizeStudents } from "./summarize-students";

it("counts groups and lists students without a ticket", () => {
    expect(summarizeStudents([
        { name: "A", group: "", ticketNumber: 3 },
        { name: "B", group: "КН-10", ticketNumber: 1 },
        { name: "C", group: " КН-2 ", ticketNumber: null },
        { name: " ", email: "d@example.com", group: "КН-10" },
    ])).toEqual({
        total: 4,
        withoutTicket: 2,
        missing: ["C", "d@example.com"],
        groups: [{ name: "КН-2", total: 1 }, { name: "КН-10", total: 2 }, { name: "", total: 1 }],
    });
});

it("names only the first students without a ticket", () => {
    const summary = summarizeStudents(Array.from({ length: 9 }, (_, i) => ({ name: `S${i}` })));
    expect(summary.withoutTicket).toBe(9);
    expect(summary.missing).toEqual(["S0", "S1", "S2", "S3", "S4", "S5"]);
});

it("handles an empty list", () => {
    expect(summarizeStudents([])).toEqual({ total: 0, withoutTicket: 0, missing: [], groups: [] });
});
