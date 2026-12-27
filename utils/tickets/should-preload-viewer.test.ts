import { describe, expect, it } from "vitest";
import { shouldPreloadViewer } from "./should-preload-viewer";

const today = "2027-01-12";

describe("shouldPreloadViewer", () => {
    it("loads while the student waits on the exam day", () => {
        expect(shouldPreloadViewer({ canOpen: false, date: today, today })).toBe(true);
    });

    it("loads when the exam has no date", () => {
        expect(shouldPreloadViewer({ canOpen: false, date: null, today })).toBe(true);
    });

    it("does not load on other days", () => {
        expect(shouldPreloadViewer({ canOpen: false, date: "2027-01-13", today })).toBe(false);
        expect(shouldPreloadViewer({ canOpen: false, date: "2027-01-11", today })).toBe(false);
    });

    it("loads whenever the ticket can be opened", () => {
        expect(shouldPreloadViewer({ canOpen: true, date: "2027-01-11", today })).toBe(true);
    });
});
