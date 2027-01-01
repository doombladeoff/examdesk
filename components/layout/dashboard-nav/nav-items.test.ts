import { describe, expect, it, vi } from "vitest";

vi.mock("@/utils/tracking/leave-tracking", () => ({ LEAVE_TRACKING_ENABLED: true }));

import { HOME_ITEM, MANAGEMENT_ITEMS, isActiveItem } from "./nav-items";

const active = (pathname: string) => [HOME_ITEM, ...MANAGEMENT_ITEMS]
    .filter(item => isActiveItem(item.href, pathname))
    .map(item => item.href);

describe("isActiveItem", () => {
    it.each([
        ["/", ["/"]],
        ["/exam", ["/exam"]],
        ["/exam/42/edit", ["/exam"]],
        ["/exam/tracking", ["/exam/tracking"]],
        ["/admin/students/7", ["/admin/students"]],
        ["/admin/teachers/7", ["/admin/teachers"]],
        ["/admin/access", ["/admin/access"]],
        ["/examples", []],
    ])("marks one section for %s", (pathname, expected) => {
        expect(active(pathname)).toEqual(expected);
    });
});
