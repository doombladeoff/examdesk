import {
    PDFArray,
    PDFDict,
    PDFDocument,
    PDFName,
    PDFRawStream,
    PDFStream,
    decodePDFRawStream,
    type PDFPage,
} from "@cantoo/pdf-lib";

/** Всё, что нужно для показа страницы. Остальные ключи могут вести к другим страницам. */
const PAGE_KEYS = ["Type", "Parent", "MediaBox", "CropBox", "Rotate", "UserUnit", "Group", "Resources", "Contents", "Annots"];
/** Видимая часть пометки (штамп, подпись) без ссылок и переходов. */
const ANNOTATION_KEYS = ["Type", "Subtype", "Rect", "AP", "AS", "F"];
/** Ресурсы, в которых может лежать содержимое других билетов. */
const PRUNED_RESOURCES = ["XObject", "Pattern", "Font"];

function pick(dict: PDFDict, keys: string[]) {
    const copy = dict.context.obj({});
    for (const key of keys.map(k => PDFName.of(k))) {
        const value = dict.get(key);
        if (value) copy.set(key, value);
    }
    return copy;
}

function contentStreams(page: PDFPage) {
    const contents = page.node.Contents();
    if (contents instanceof PDFArray) {
        return Array.from({ length: contents.size() }, (_, i) => contents.lookup(i));
    }
    return contents ? [contents] : [];
}

/** Имена, которые встречаются в командах страницы, или null, если их нельзя прочитать. */
function usedNames(page: PDFPage) {
    const used = new Set<PDFName>();
    try {
        for (const stream of contentStreams(page)) {
            if (!(stream instanceof PDFRawStream)) return null;
            const text = Buffer.from(decodePDFRawStream(stream).decode()).toString("latin1");
            for (const [, name] of text.matchAll(/\/([^\s()<>[\]{}/%]+)/g)) used.add(PDFName.of(name));
        }
        return used;
    }
    catch {
        return null;
    }
}

/**
 * Один набор ресурсов часто общий для всех страниц: без чистки картинки чужих
 * билетов остались бы внутри файла, хотя на странице их не видно.
 */
function pruneResources(page: PDFPage) {
    const resources = page.node.Resources();
    const used = usedNames(page);
    if (!resources || !used) return;

    const xObjects = resources.lookupMaybe(PDFName.of("XObject"), PDFDict);
    // Форма без своих ресурсов берёт их у страницы: тогда по командам страницы не всё видно
    const inherits = xObjects?.keys().some((key) => {
        if (!used.has(key)) return false;
        const object = xObjects.lookup(key);
        return object instanceof PDFStream
            && object.dict.get(PDFName.of("Subtype")) === PDFName.of("Form")
            && !object.dict.get(PDFName.of("Resources"));
    });

    if (inherits) return;

    const copy = resources.clone();
    for (const category of PRUNED_RESOURCES.map(k => PDFName.of(k))) {
        const entries = resources.lookupMaybe(category, PDFDict);
        if (!entries) continue;
        const kept = entries.context.obj({});
        for (const [key, value] of entries.entries()) if (used.has(key)) kept.set(key, value);
        copy.set(category, kept);
    }
    page.node.set(PDFName.of("Resources"), copy);
}

function cleanPage(page: PDFPage) {
    pruneResources(page);

    const keep = new Set(PAGE_KEYS.map(k => PDFName.of(k)));
    for (const key of page.node.keys()) if (!keep.has(key)) page.node.delete(key);

    const annotations = page.node.Annots();
    if (!annotations) return;
    const safe = Array.from({ length: annotations.size() }, (_, i) => annotations.lookup(i))
        .filter(item => item instanceof PDFDict)
        .filter(item => item.get(PDFName.of("AP")))
        .map(item => pick(item, ANNOTATION_KEYS));
    page.node.set(PDFName.of("Annots"), page.node.context.obj(safe));
}

export async function countPdfPages(source: Uint8Array) {
    return (await PDFDocument.load(source, { updateMetadata: false })).getPageCount();
}

/**
 * Новый PDF только с одной страницей исходного файла. null, если такой страницы нет.
 * Номер страницы считается с единицы и совпадает с номером билета.
 */
export async function extractPdfPage(source: Uint8Array, pageNumber: number): Promise<Uint8Array | null> {
    if (!Number.isSafeInteger(pageNumber) || pageNumber < 1) return null;

    const document = await PDFDocument.load(source, { updateMetadata: false });
    if (pageNumber > document.getPageCount()) return null;

    cleanPage(document.getPage(pageNumber - 1));
    const result = await PDFDocument.create({ updateMetadata: false });
    const [page] = await result.copyPages(document, [pageNumber - 1]);
    result.addPage(page);
    return result.save();
}
