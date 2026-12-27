import { beforeEach, expect, it, vi } from "vitest";

const { state, listLeaveEvents } = vi.hoisted(() => ({
    state: { active: false },
    listLeaveEvents: vi.fn(async () => [{ id: "a" }]),
}));

vi.mock("@/utils/tracking/leave-tracking", () => ({ LEAVE_TRACKING_ENABLED: true }));
vi.mock("@/lib/tracking/leave-events", () => ({ listLeaveEvents }));
vi.mock("@/lib/auth/session", () => ({ getVerifiedSession: async () => ({ isAdmin: true }) }));
vi.mock("@/lib/exams/exams", () => ({ hasActiveExam: async () => state.active }));

import { GET } from "./route";

const get = async (query: string) => (await GET(new Request(`https://localhost/api/exam/leave-events${query}`))).json();

beforeEach(() => {
    listLeaveEvents.mockClear();
    state.active = false;
});

it("does not read the log for an idle client while no exam is running", async () => {
    expect(await get("?since=2026-12-25T10:00:00.000Z&idle=1")).toEqual({ active: false, events: [] });
    expect(listLeaveEvents).not.toHaveBeenCalled();
});

it("reads the log on the first load, after an exam ends and when one starts", async () => {
    expect(await get("")).toEqual({ active: false, events: [{ id: "a" }] });
    expect(await get("?since=2026-12-25T10:00:00.000Z")).toEqual({ active: false, events: [{ id: "a" }] });
    state.active = true;
    expect(await get("?since=2026-12-25T10:00:00.000Z&idle=1")).toEqual({ active: true, events: [{ id: "a" }] });
});
