import { expect, it } from "vitest";
import { summarizeAbsence } from "./summarize-absence";

const at = "2026-12-26T10:00:00.000Z";

it("counts leaves and time away in total and per exam", () => {
    const { total, byExam } = summarizeAbsence([
        { examId: "a", at, returnedAt: "2026-12-26T10:00:05.000Z" },
        { examId: "a", at, returnedAt: null },
        { examId: "b", at, returnedAt: "2026-12-26T10:01:00.000Z" },
        { at },
    ]);
    expect(total).toEqual({ count: 4, totalMs: 65_000 });
    expect(byExam.get("a")).toEqual({ count: 2, totalMs: 5_000 });
    expect(byExam.get("b")).toEqual({ count: 1, totalMs: 60_000 });
});

it("does not subtract time when the clock order is wrong", () => {
    const { total } = summarizeAbsence([{ at, returnedAt: "2026-12-26T09:59:00.000Z" }]);
    expect(total).toEqual({ count: 1, totalMs: 0 });
});
