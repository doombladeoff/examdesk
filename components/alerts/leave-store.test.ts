import { expect, it } from "vitest";
import type { LeaveEvent } from "@/types/leave-event";
import { mergeLeaveEvents } from "./leave-store";

const event = (id: string, returnedAt: string | null = null) => ({ id, returnedAt }) as LeaveEvent;

it("replaces a known event when the student returns and adds new ones", () => {
    const back = event("a", "2026-12-25T12:00:00Z");
    expect(mergeLeaveEvents([event("a"), event("b")], [back, event("c")])).toEqual([back, event("b"), event("c")]);
});
