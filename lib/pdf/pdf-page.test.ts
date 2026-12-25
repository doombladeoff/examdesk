import { PDFDocument, PDFName, PDFRawStream, PDFString, StandardFonts, decodePDFRawStream } from "@cantoo/pdf-lib";
import { describe, expect, it } from "vitest";
import { extractPdfPage } from "./pdf-page";

/** Весь файл как текст, вместе с распакованными потоками: так виден любой след другой страницы. */
async function dump(bytes: Uint8Array) {
    const doc = await PDFDocument.load(bytes);
    return doc.context.enumerateIndirectObjects().map(([, object]) => {
        if (!(object instanceof PDFRawStream)) return object.toString();
        return object.dict.toString() + Buffer.from(decodePDFRawStream(object).decode()).toString("latin1");
    }).join("\n");
}

const hex = (text: string) => Buffer.from(text).toString("hex").toUpperCase();

async function tickets() {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const pages = [1, 2, 3].map((n) => {
        const page = doc.addPage([300 + n, 400]);
        page.drawText(`TICKET-${n}`, { font });
        return page;
    });
    return { doc, pages };
}

describe("extractPdfPage", () => {
    it("returns only the requested page", async () => {
        const { doc } = await tickets();
        const result = (await extractPdfPage(await doc.save(), 2))!;

        const loaded = await PDFDocument.load(result);
        expect(loaded.getPageCount()).toBe(1);
        expect(loaded.getPage(0).getWidth()).toBe(302);
        const text = await dump(result);
        expect(text).toContain(hex("TICKET-2"));
        expect(text).not.toContain(hex("TICKET-1"));
        expect(text).not.toContain(hex("TICKET-3"));
    });

    it("does not follow links to other pages", async () => {
        const { doc, pages } = await tickets();
        const link = doc.context.obj({ Type: "Annot", Subtype: "Link", Rect: [0, 0, 9, 9], Dest: [pages[2].ref, "Fit"], AP: {} });
        pages[0].node.set(PDFName.of("Annots"), doc.context.obj([doc.context.register(link)]));
        pages[0].node.set(PDFName.of("B"), doc.context.obj([pages[1].ref]));

        const text = await dump((await extractPdfPage(await doc.save(), 1))!);
        expect(text).toContain(hex("TICKET-1"));
        expect(text).not.toContain(hex("TICKET-2"));
        expect(text).not.toContain(hex("TICKET-3"));
    });

    it("drops shared resources that the page does not use", async () => {
        const { doc, pages } = await tickets();
        const form = (secret: string) => doc.context.register(
            doc.context.stream(`(${secret}) Tj`, { Type: "XObject", Subtype: "Form", BBox: [0, 0, 9, 9], Resources: {} }),
        );
        const shared = doc.context.obj({ XObject: { Mine: form("MY-SCAN"), Other: form("OTHER-SCAN") } });
        pages[0].node.set(PDFName.of("Resources"), doc.context.register(shared));
        pages[0].node.set(PDFName.of("Contents"), doc.context.register(doc.context.flateStream("q /Mine Do Q")));

        const text = await dump((await extractPdfPage(await doc.save(), 1))!);
        expect(text).toContain("MY-SCAN");
        expect(text).not.toContain("OTHER-SCAN");
    });

    it("does not copy document details", async () => {
        const { doc } = await tickets();
        doc.setTitle("SECRET");
        doc.catalog.set(PDFName.of("Note"), PDFString.of("SECRET"));
        expect(await dump((await extractPdfPage(await doc.save(), 1))!)).not.toContain("SECRET");
    });

    it.each([0, -1, 1.5, 4, Number.NaN])("has no page %d", async (n) => {
        const { doc } = await tickets();
        expect(await extractPdfPage(await doc.save(), n)).toBeNull();
    });
});
