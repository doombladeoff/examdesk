import { expect, it } from "vitest";
import { dayInKyiv } from "@/utils/date/calendar";
import { findProblems, pendingExams, upcomingExams } from "./plan-exams";

const today = "2027-01-12";
const exam = (id: string, date: string | null, more = {}) =>
    ({ id, active: false, finishedAt: null as string | null, uniqueTickets: false, schedule: { date, start: null as string | null, end: null }, ...more });
const ids = (exams: { id: string }[]) => exams.map(({ id }) => id);

it("uses the Kyiv day", () => {
    expect(dayInKyiv("2027-01-12T21:59:00Z")).toBe("2027-01-12");
    expect(dayInKyiv("2027-01-12T22:00:00Z")).toBe("2027-01-13");
});

it("lists upcoming exams from the nearest one", () => {
    const timed = { schedule: { date: today, start: "09:00", end: "10:00" } };
    expect(ids(upcomingExams([
        exam("later", "2027-02-01"),
        exam("today", today),
        exam("timed", today, timed),
        exam("past", "2027-01-11"),
        exam("undated", null),
        exam("running", today, { active: true }),
        exam("done", today, { finishedAt: "2027-01-12T08:00:00Z" }),
        exam("again", "2027-01-20", { finishedAt: "2026-12-01T08:00:00Z" }),
    ], today))).toEqual(["timed", "today", "again", "later"]);
});

it("does not check exams that are over", () => {
    expect(ids(pendingExams([
        exam("new", null),
        exam("done", null, { finishedAt: "2027-01-01T08:00:00Z" }),
        exam("early", "2027-01-05", { finishedAt: "2027-01-04T08:00:00Z" }),
    ], today))).toEqual(["new"]);
});

it("finds what needs attention", () => {
    const row = (ticketNumber: number | null, email = "a@example.com") => ({ email, group: "1", ticketNumber });
    expect(findProblems(exam("ok", today), [row(1), row(2)], today)).toBeNull();
    expect(findProblems(exam("empty", "2027-01-11"), [], today)).toMatchObject({ overdue: true, noStudents: true });
    expect(findProblems(exam("rows", null), [row(3), row(3), row(null, "")], today))
        .toEqual({ overdue: false, noStudents: false, withoutEmail: 1, withoutTicket: 1, repeated: [3] });
});
