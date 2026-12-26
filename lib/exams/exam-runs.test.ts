import { beforeEach, expect, it, vi } from "vitest";

const { state } = vi.hoisted(() => ({
    state: { recorded: [] as string[], earlier: [] as { id: string; name: string; startedAt: null; finishedAt: string; runId: string | null }[] },
}));

vi.mock("server-only", () => ({}));
vi.mock("firebase-admin/firestore", () => ({ FieldValue: {} }));
vi.mock("@/lib/exams/exams", () => ({ listFinishedExams: async () => state.earlier }));
vi.mock("@/lib/firebase/admin-db", () => {
    const newest = () => [...state.recorded].sort().reverse();
    const query = (from = 0, size = Infinity) => ({
        where: () => query(from, size),
        orderBy: () => query(from, size),
        offset: (n: number) => query(n, size),
        limit: (n: number) => query(from, n),
        count: () => ({ get: async () => ({ data: () => ({ count: state.recorded.length }) }) }),
        get: async () => ({
            docs: newest().slice(from, from + size).map(at => ({ id: at, data: () => ({ name: "Math", finishedAt: { toDate: () => new Date(at) } }) })),
        }),
    });
    return { adminDb: () => ({ collection: () => query() }) };
});

import { RUNS_PAGE_SIZE, listExamRuns } from "./exam-runs";

const day = (n: number) => new Date(Date.UTC(2026, 0, n)).toISOString();
const earlier = (n: number, runId: string | null = null) => ({ id: `exam${n}`, name: "Old", startedAt: null, finishedAt: day(n), runId });

beforeEach(() => {
    state.recorded = [];
    state.earlier = [];
});

it("shows every run once, newest first, with earlier exams mixed in", async () => {
    state.recorded = Array.from({ length: 30 }, (_, i) => day(i * 2 + 2));
    state.earlier = [1, 15, 37, 39, 99].map(n => earlier(n));
    const { pages } = await listExamRuns(1);
    expect(pages).toBe(Math.ceil(35 / RUNS_PAGE_SIZE));
    const all = [];
    for (let page = 1; page <= pages; page++) all.push(...(await listExamRuns(page)).runs.map(run => run.finishedAt));
    expect(all).toEqual([...state.recorded, ...state.earlier.map(exam => exam.finishedAt)].sort().reverse());
});

it("falls back to an existing page", async () => {
    expect(await listExamRuns(5)).toEqual({ runs: [], page: 1, pages: 1 });
    state.recorded = Array.from({ length: RUNS_PAGE_SIZE + 1 }, (_, i) => day(i + 1));
    expect(await listExamRuns(9)).toMatchObject({ page: 2, pages: 2, runs: [{ finishedAt: day(1) }] });
    expect(await listExamRuns(NaN)).toMatchObject({ page: 1 });
    expect(await listExamRuns(-3)).toMatchObject({ page: 1 });
});

it("skips exams whose run is recorded or removed", async () => {
    state.earlier = [earlier(1, "hidden"), earlier(2)];
    expect((await listExamRuns(1)).runs.map(run => run.id)).toEqual(["exam2"]);
});
