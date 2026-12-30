import "server-only";
import { countPdfPages, extractPdfPage } from "@/lib/pdf/pdf-page";
import { createTtlCache } from "@/lib/cache/ttl-cache";

/**
 * Исходный файл с билетами: он один на всю группу, а открывают его почти одновременно.
 * Права проверяет маршрут до обращения сюда. Десять минут: опоздавшие не ждут Drive,
 * а его короткий сбой не мешает открыть билет. Столько же может быть видна старая версия файла.
 */
const sources = createTtlCache<Uint8Array>({ ttlMs: 10 * 60_000, maxEntries: 3 });

async function download(fileId: string) {
    const res = await fetch(`https://drive.google.com/uc?export=download&id=${fileId}`, { cache: "no-store", signal: AbortSignal.timeout(30_000) });
    if (!res.ok || res.headers.get("content-type")?.includes("text/html")) {
        throw new Error(`Drive did not return a file: HTTP ${res.status}`);
    }
    return new Uint8Array(await res.arrayBuffer());
}

/**
 * Сколько билетов в файле: одна страница — один билет. Это проверка файла, поэтому он всегда
 * скачивается заново. Удачная загрузка обновляет копию для студентов, неудачная её не трогает.
 */
export async function getTicketCount(fileId: string) {
    const source = await download(fileId);
    const count = await countPdfPages(source);
    sources.delete(fileId);
    await sources.get(fileId, async () => source);
    return count;
}

/** PDF из одной страницы с номером билета или null, если такой страницы нет. */
export async function getTicketPage(fileId: string, ticketNumber: number) {
    const source = await sources.get(fileId, () => download(fileId));
    return source && extractPdfPage(source, ticketNumber);
}
