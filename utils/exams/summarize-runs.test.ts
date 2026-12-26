import { expect, it } from "vitest";
import { summarizeRuns } from "./summarize-runs";

it("sums students and time, and skips unknown values", () => {
    expect(summarizeRuns([
        { startedAt: "2026-12-26T10:00:00.000Z", finishedAt: "2026-12-26T11:00:00.000Z", students: 12 },
        { startedAt: null, finishedAt: "2026-12-26T11:00:00.000Z", students: null },
        { startedAt: "2026-12-26T12:00:00.000Z", finishedAt: "2026-12-26T11:00:00.000Z", students: 3 },
    ])).toEqual({ count: 3, students: 15, totalMs: 3_600_000 });
});

it("is zero without runs", () => {
    expect(summarizeRuns([])).toEqual({ count: 0, students: 0, totalMs: 0 });
});
