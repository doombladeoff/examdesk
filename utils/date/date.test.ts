import { describe, expect, it } from "vitest";
import { formatDateTime, formatDuration, formatRelative, toDate } from "./date";

describe("formatDateTime", () => {
    const iso = "2026-12-25T16:31:05.000Z";

    it("uses the requested time zone", () => {
        expect(formatDateTime(iso, "uk", { timeZone: "UTC" })).toContain("16:31");
        expect(formatDateTime(iso, "uk", { timeZone: "Europe/Kyiv" })).toContain("18:31");
    });

    it("shows seconds only on request", () => {
        expect(formatDateTime(iso, "uk", { timeZone: "UTC" })).not.toContain("16:31:05");
        expect(formatDateTime(iso, "uk", { timeZone: "UTC", seconds: true })).toContain("16:31:05");
    });
});

it("formatRelative picks the largest fitting unit", () => {
    const now = Date.parse("2026-12-25T12:00:00Z");
    expect(formatRelative("2026-12-25T11:59:30Z", "en", "just now", now)).toBe("just now");
    expect(formatRelative("2026-12-25T11:55:00Z", "en", "just now", now)).toBe("5 minutes ago");
    expect(formatRelative("2026-12-24T12:00:00Z", "en", "just now", now)).toBe("yesterday");
});

it("toDate accepts timestamps, strings and numbers", () => {
    const date = new Date(0);
    expect(toDate({ toDate: () => date })).toBe(date);
    expect(toDate("1970-01-01T00:00:00Z")).toEqual(date);
    expect(toDate("nope")).toBeNull();
    expect(toDate(null)).toBeNull();
});

it.each([
    [200, "1 с"],
    [15_000, "15 с"],
    [120_000, "2 мин"],
    [135_400, "2 мин 15 с"],
    [3_900_000, "1 ч 5 мин"],
])("formatDuration turns %i ms into «%s»", (ms, text) => {
    expect(formatDuration(ms, "ru").replace(/\s/g, " ")).toBe(text);
});
