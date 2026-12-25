import { describe, expect, it } from "vitest";
import { getHostname, isValidUrl, safeNextPath } from "./url";

describe("safeNextPath", () => {
    it("keeps internal paths", () => {
        expect(safeNextPath("/exam/abc?tab=1&x=%20")).toBe("/exam/abc?tab=1&x=%20");
    });

    it.each([undefined, "", "//evil.test", "/\\evil.test", "https://evil.test", "exam", "/a\nb"])("falls back for %j", (next) => {
        expect(safeNextPath(next, "/home")).toBe("/home");
    });
});

describe("links", () => {
    it("accepts only http and https", () => {
        expect(isValidUrl("https://example.com")).toBe(true);
        expect(isValidUrl("javascript:alert(1)")).toBe(false);
    });

    it("shows a hostname without www", () => {
        expect(getHostname("https://www.example.com/a")).toBe("example.com");
        expect(getHostname("nope")).toBeNull();
    });
});
