import { PDFDocument } from "@cantoo/pdf-lib";
import { afterAll, afterEach, beforeEach, expect, it, vi } from "vitest";
import { getTicketCount, getTicketPage } from "./ticket-pdf";

vi.mock("server-only", () => ({}));
// До загрузки модуля: кеш берёт Date.now при создании
vi.hoisted(() => vi.useFakeTimers({ toFake: ["Date"] }));

const drive = vi.fn<typeof fetch>();

async function file(pages: number) {
    const document = await PDFDocument.create();
    for (let i = 0; i < pages; i++) document.addPage();
    return new Response(Buffer.from(await document.save()), { headers: { "content-type": "application/pdf" } });
}

beforeEach(() => {
    vi.stubGlobal("fetch", drive);
});

afterEach(() => {
    vi.unstubAllGlobals();
    drive.mockReset();
});

afterAll(() => {
    vi.useRealTimers();
});

it("downloads the file once for the whole group and keeps it for ten minutes", async () => {
    drive.mockImplementation(() => file(30));
    const pages = await Promise.all(Array.from({ length: 30 }, (_, i) => getTicketPage("group", i + 1)));
    expect(pages.every(Boolean)).toBe(true);
    vi.setSystemTime(Date.now() + 9 * 60_000);
    await getTicketPage("group", 1);
    expect(drive).toHaveBeenCalledTimes(1);

    vi.setSystemTime(Date.now() + 2 * 60_000);
    await getTicketPage("group", 1);
    expect(drive).toHaveBeenCalledTimes(2);
});

it("checks the current file and gives it to students", async () => {
    drive.mockResolvedValueOnce(await file(1)).mockResolvedValueOnce(await file(2));
    expect(await getTicketPage("replaced", 2)).toBeNull();
    expect(await getTicketCount("replaced")).toBe(2);
    expect(await getTicketPage("replaced", 2)).not.toBeNull();
    expect(drive).toHaveBeenCalledTimes(2);
});

it("keeps the students' copy when a check fails", async () => {
    drive.mockResolvedValueOnce(await file(1)).mockResolvedValueOnce(new Response(null, { status: 503 }));
    await getTicketPage("kept", 1);
    await expect(getTicketCount("kept")).rejects.toThrow("503");
    expect(await getTicketPage("kept", 1)).not.toBeNull();
});
