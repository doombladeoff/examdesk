import { describe, expect, it } from "vitest";
import { googlePhoto } from "./google-photo";

const base = "https://lh3.googleusercontent.com";

describe("googlePhoto", () => {
    it("replaces the size at the end of the address", () => {
        expect(googlePhoto(`${base}/a/ACg8oc_x-1=s96-c`, 64)).toBe(`${base}/a/ACg8oc_x-1=s64-c`);
    });

    it("adds a size when there is none", () => {
        expect(googlePhoto(`${base}/a/ACg8oc`, 80)).toBe(`${base}/a/ACg8oc=s80-c`);
    });

    it("replaces the size in old addresses with a folder", () => {
        expect(googlePhoto(`${base}/-abc/AAAA/s96-c/photo.jpg`, 176)).toBe(`${base}/-abc/AAAA/s176-c/photo.jpg`);
    });

    it("rejects missing, broken and foreign addresses", () => {
        for (const photo of [null, undefined, "", "photo.jpg", "https://example.com/a=s96-c", "http://lh3.googleusercontent.com/a=s96-c"]) {
            expect(googlePhoto(photo, 64)).toBeNull();
        }
    });
});
