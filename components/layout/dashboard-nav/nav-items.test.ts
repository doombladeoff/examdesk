import { describe, expect, it } from "vitest";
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
        ["/examples", []],
    ])("marks one section for %s", (pathname, expected) => {
        expect(active(pathname)).toEqual(expected);
    });
});
