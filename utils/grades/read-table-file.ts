import type { TableSheet } from "@/types/grade-table";
import { readTableSheet } from "./grade-table";
import { readConditionalFills, readThemeColors, toFill } from "./sheet-colors";

/** Дальше этих границ в ведомости бывает только случайное форматирование. */
const MAX_SHEET_ROWS = 3000;
const MAX_SHEET_COLUMNS = 200;

type FileParts = Record<string, { content?: ArrayLike<number> } | undefined>;

/** Листы файла, в которых есть студенты, вместе с цветами ячеек и формулами общего балла. Библиотека (около 400 КБ) загружается только здесь. */
export async function readTableFile(file: File): Promise<TableSheet[]> {
    if (!/\.xlsx?$/i.test(file.name)) throw new Error("Not a spreadsheet");
    const [xlsx, data] = await Promise.all([import("xlsx"), file.arrayBuffer()]);
    const book = xlsx.read(data, { type: "array", cellStyles: true, sheetStubs: true, bookFiles: true });
    const parts = ((book as { files?: FileParts }).files ?? {});
    // В старом формате .xls частей нет: останутся цвета, которые прочитала библиотека
    const part = (path: string) => {
        const content = parts[path]?.content;
        return content ? new TextDecoder().decode(Uint8Array.from(content)) : "";
    };
    const theme = readThemeColors(part("xl/theme/theme1.xml"));
    const styles = part("xl/styles.xml");
    const paths = sheetPaths(part("xl/workbook.xml"), part("xl/_rels/workbook.xml.rels"));

    const sheets = book.SheetNames.flatMap((name, index) => {
        const sheet = book.Sheets[name];
        if (!sheet["!ref"]) return [];
        const { s: start, e: end } = xlsx.utils.decode_range(sheet["!ref"]);
        const range = { s: start, e: { r: Math.min(end.r, start.r + MAX_SHEET_ROWS), c: Math.min(end.c, start.c + MAX_SHEET_COLUMNS) } };
        // blankrows: номер строки в массиве должен совпадать с номером в файле, по нему ищется цвет
        const rows = xlsx.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: null, blankrows: true, range });
        const cellAt = (row: number, column: number) => sheet[xlsx.utils.encode_cell({ r: row, c: column })];
        const conditional = readConditionalFills(part(paths[index] ?? ""), styles, theme, (row, column) => {
            const value = cellAt(row, column)?.v;
            return typeof value === "number" || typeof value === "string" ? value : null;
        });
        return readTableSheet(name, rows, (row, column) => {
            const [r, c] = [row + start.r, column + start.c];
            const style = cellAt(r, c)?.s;
            return conditional(r, c) ?? (style?.patternType && style.patternType !== "none" ? toFill(style.fgColor, theme) : null);
        }, { start, at: (row, column) => cellAt(row + start.r, column + start.c)?.f }) ?? [];
    });
    if (!sheets.length) throw new Error("No students found");
    return sheets;
}

/** Пути к листам внутри файла в порядке вкладок: номер в имени с порядком не связан. */
function sheetPaths(workbook: string, relations: string) {
    const targets = new Map([...relations.matchAll(/<Relationship\s[^>]*>/g)].map(([tag]) => [/\sId="([^"]*)"/.exec(tag)?.[1], /\sTarget="([^"]*)"/.exec(tag)?.[1]]));
    return [...workbook.matchAll(/<sheet\s[^>]*>/g)].map(([tag]) => {
        const target = targets.get(/\sr:id="([^"]*)"/.exec(tag)?.[1]) ?? "";
        return target.startsWith("/") ? target.slice(1) : `xl/${target}`;
    });
}
