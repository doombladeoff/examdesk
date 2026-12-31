import { expect, it } from "vitest";
import { dayInKyiv } from "@/utils/date/calendar";
import { currentExams, findProblems, finishedExams, pendingExams, rankProblems, upcomingExams } from "./plan-exams";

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

it("waits for an exam that was finished before its new start on the same day", () => {
    const at = (id: string, start: string | null) => exam(id, today, { finishedAt: "2027-01-12T11:54:00Z", schedule: { date: today, start, end: null } });
    // Завершён в 13:54 по Киеву
    expect(ids(upcomingExams([at("again", "15:00"), at("held", "13:00"), at("exact", "13:54"), at("untimed", null)], today))).toEqual(["again"]);
});

it("does not check exams that are over", () => {
    expect(ids(pendingExams([
        exam("new", null),
        exam("done", null, { finishedAt: "2027-01-01T08:00:00Z" }),
        exam("early", "2027-01-05", { finishedAt: "2027-01-04T08:00:00Z" }),
    ], today))).toEqual(["new"]);
});

it("splits exams into pending and finished ones", () => {
    const all = [
        exam("new", null),
        exam("first", "2027-01-05", { finishedAt: "2027-01-05T08:00:00Z" }),
        exam("restarted", "2027-01-05", { active: true, finishedAt: "2027-01-05T08:00:00Z" }),
        exam("rescheduled", "2027-01-20", { finishedAt: "2027-01-05T08:00:00Z" }),
        exam("last", today, { finishedAt: "2027-01-12T08:00:00Z" }),
    ];
    expect(ids(pendingExams(all, today))).toEqual(["new", "restarted", "rescheduled"]);
    expect(ids(finishedExams(all, today))).toEqual(["last", "first"]);
});

it("puts running exams first and sorts the rest by date", () => {
    const at = (start: string) => ({ schedule: { date: "2027-01-20", start, end: null } });
    expect(ids(currentExams([
        exam("undated", null),
        exam("untimed", "2027-01-20"),
        exam("afternoon", null, at("13:10")),
        exam("morning", null, at("07:45")),
        exam("overdue", "2027-01-11"),
        exam("done", today, { finishedAt: "2027-01-12T08:00:00Z" }),
        exam("running", "2027-02-01", { active: true }),
    ], today))).toEqual(["running", "overdue", "morning", "afternoon", "untimed", "undated"]);
});

it("finds what needs attention", () => {
    const row = (ticketNumber: number | null, email = "a@example.com") => ({ email, group: "1", ticketNumber });
    expect(findProblems(exam("ok", today), [row(1), row(2)], today)).toBeNull();
    expect(findProblems(exam("empty", "2027-01-11"), [], today)).toMatchObject({ overdue: true, noStudents: true });
    expect(findProblems(exam("rows", today), [row(3), row(3), row(null, "")], today))
        .toEqual({ overdue: false, noStudents: false, withoutEmail: 1, withoutTicket: 1, repeated: [3] });
});

it("mentions missing tickets only when the exam is due", () => {
    const rows = [{ email: "a@example.com", group: "1", ticketNumber: null }];
    expect(findProblems(exam("later", "2027-01-13"), rows, today)).toBeNull();
    expect(findProblems(exam("undated", null), rows, today)).toBeNull();
    for (const due of [exam("today", today), exam("past", "2027-01-11"), exam("running", null, { active: true })]) {
        expect(findProblems(due, rows, today)).toMatchObject({ withoutTicket: 1 });
    }
});

it("puts exams that only miss tickets last", () => {
    const row = (ticketNumber: number | null, email = "a@example.com") => ({ email, group: "1", ticketNumber });
    const found = [exam("tickets", today), exam("email", "2027-01-20")].map((item, i) =>
        ({ id: item.id, problems: findProblems(item, [i ? row(1, "") : row(null)], today)! }));
    expect(ids(rankProblems(found))).toEqual(["email", "tickets"]);
});
