import { describe, expect, it } from "vitest";
import { getDriveFileId, parseTicketLink } from "./ticketPreview";

describe("parseTicketLink", () => {
    it.each(["", "   ", "not a url", "javascript:alert(1)", "ftp://example.com/a.pdf", null, 5])("rejects %j", (raw) => {
        expect(parseTicketLink(raw)).toBeNull();
    });

    it("keeps an ordinary link without a preview", () => {
        expect(parseTicketLink("https://example.com/ticket")).toEqual({ href: "https://example.com/ticket", embed: null });
    });
});

describe("getDriveFileId", () => {
    it.each([
        "https://drive.google.com/file/d/abc_123-X/view?usp=sharing",
        "https://drive.google.com/open?id=abc_123-X",
        "https://drive.google.com/uc?export=download&id=abc_123-X",
    ])("finds the file id in %s", (url) => {
        expect(getDriveFileId(url)).toBe("abc_123-X");
    });

    it("does not accept look-alike hosts or plain PDFs", () => {
        expect(getDriveFileId("https://drive.google.com.evil.test/file/d/abc/view")).toBeNull();
        expect(getDriveFileId("https://example.com/a.pdf")).toBeNull();
    });
});
