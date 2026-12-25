import { expect, it } from "vitest";
import { summarizeStudents } from "./summarize-students";

it("counts students and missing tickets and lists each group once", () => {
    expect(summarizeStudents([
        { group: "КН-10", ticketNumber: 1 },
        { group: " КН-2 ", ticketNumber: null },
        { group: "КН-10" },
        { group: "", ticketNumber: 3 },
    ])).toEqual({ total: 4, withoutTicket: 2, groups: ["КН-2", "КН-10"] });
});

it("handles an empty list", () => {
    expect(summarizeStudents([])).toEqual({ total: 0, withoutTicket: 0, groups: [] });
});
