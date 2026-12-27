import { expect, it } from "vitest";
import { checkExamData } from "./check-exam";

const row = (name: string, group: string, ticketNumber: number | null, email = `${name}@example.com`) => ({ name, email, group, ticketNumber });
const pdf = { pdf: "ok", pages: 5 } as const;

it("finds nothing when everything is ready", () => {
    const check = checkExamData([row("A", "1", 1), row("B", "1", 5)], { unique: false, ...pdf });
    expect(check).toMatchObject({ students: 2, withoutEmail: { total: 0 }, withoutTicket: { total: 0 }, repeated: [], beyondPages: { total: 0 } });
});

it("names the students with problems", () => {
    const check = checkExamData([row("A", "1", null, " "), row("B", "1", 6), row("C", "1", 6)], { unique: false, ...pdf });
    expect(check.withoutEmail).toEqual({ total: 1, names: ["A"] });
    expect(check.withoutTicket).toEqual({ total: 1, names: ["A"] });
    expect(check.repeated).toEqual([6]);
    expect(check.beyondPages).toEqual({ total: 2, names: ["B", "C"] });
});

it("counts a repeat between groups only when tickets must be unique for everyone", () => {
    const students = [row("A", "1", 3), row("B", "2", 3)];
    expect(checkExamData(students, { unique: false, ...pdf }).repeated).toEqual([]);
    expect(checkExamData(students, { unique: true, ...pdf }).repeated).toEqual([3]);
});
