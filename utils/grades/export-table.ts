import type { CellColors, ColumnPlace, ColumnWidths, PaletteColor, TableCell } from "@/types/grade-table";
import { cellKey, isPaletteColor } from "./cell-colors";
import { excelWidth } from "./column-widths";
import { toFileFormula } from "./file-formula";
import { isFormula, type CellResult } from "./formula";
import { cellNumber } from "./grade-table";
import { columnLetters, textOnFill } from "./sheet-colors";

/** Таблица в том виде, в каком она на экране. */
export type ExportedTable = {
    sheet: string;
    student: string;
    order: readonly ColumnPlace[];
    names: readonly string[];
    title: (place: ColumnPlace) => string;
    /** Содержимое ячейки: у формулы сама формула. */
    cell: (row: number, place: ColumnPlace) => TableCell;
    result: (row: number, place: ColumnPlace) => CellResult;
    colors: CellColors;
    /** Ширина, заданная на сайте. Остальные столбцы по содержимому. */
    widths?: ColumnWidths;
};

/** Цвета палитры на белом листе: такие же светлые, как в светлой теме сайта. */
const PALETTE: Record<PaletteColor, string> = { red: "#ffc7c4", orange: "#ffe2b6", yellow: "#fff3b6", green: "#c1f1cd", blue: "#b5daff", purple: "#ecccfc" };
const HEADER_FILL = "#eeeeef";

const escape = (text: string) => text
// Служебные символы в XML запрещены: с ними Excel не откроет файл

    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "")
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll("\"", "&quot;");

/** Имя листа в Excel: до 31 знака и без []:*?/\ */
export const sheetTitle = (name: string) => name.replace(/[[\]:*?/\\]/g, " ").replace(/^'+|'+$/g, "").trim().slice(0, 31) || "Sheet1";

type Style = { bold?: boolean; fill?: string; left?: boolean };

function createStyles() {
    // Стиль 0 в Excel у всех незаполненных ячеек листа: он остаётся пустым
    const known = new Map<string, number>([["", 0]]);
    return {
        add: ({ bold = false, fill = "", left = false }: Style) => {
            const key = `${bold}|${fill}|${left}`;
            if (!known.has(key)) known.set(key, known.size);
            return known.get(key)!;
        },
        xml: () => {
            const list = [...known.keys()].map(key => key.split("|"));
            const argb = (color: string) => `FF${color.slice(1).toUpperCase()}`;
            const fonts = list.map(([bold, fill]) =>
                `<font>${bold === "true" ? "<b/>" : ""}<sz val="11"/><color rgb="${argb(fill && textOnFill(fill) === "#ffffff" ? "#ffffff" : "#000000")}"/><name val="Calibri"/></font>`);
            const fills = list.map(([, fill]) => fill
                ? `<fill><patternFill patternType="solid"><fgColor rgb="${argb(fill)}"/><bgColor indexed="64"/></patternFill></fill>`
                : `<fill><patternFill patternType="none"/></fill>`);
            const side = (name: string) => `<${name} style="thin"><color rgb="FFD0D0D4"/></${name}>`;
            const xf = (left: string, index: number) => index === 0
                ? `<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>`
                : `<xf numFmtId="0" fontId="${index}" fillId="${index + 2}" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="${left === "true" ? "left" : "center"}" vertical="center"/></xf>`;
            return `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">`
                + `<fonts count="${fonts.length}">${fonts.join("")}</fonts>`
                // Первые две заливки Excel занимает сам
                + `<fills count="${fills.length + 2}"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${fills.join("")}</fills>`
                + `<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border>${["left", "right", "top", "bottom"].map(side).join("")}<diagonal/></border></borders>`
                + `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>`
                + `<cellXfs count="${list.length}">${list.map(([, , left], index) => xf(left, index)).join("")}</cellXfs></styleSheet>`;
        },
    };
}

/** Части файла .xlsx: пути и XML. */
export function buildWorkbook({ sheet, student, order, names, title, cell, result, colors, widths: chosen = {} }: ExportedTable): Record<string, string> {
    const styles = createStyles();
    const fillOf = (row: number, place: ColumnPlace | "name") => {
        const color = colors[cellKey(row, place)];
        return color && (isPaletteColor(color) ? PALETTE[color] : color);
    };
    const text = (address: string, value: string, style: number) =>
        `<c r="${address}" s="${style}"${value ? ` t="inlineStr"><is><t xml:space="preserve">${escape(value)}</t></is></c>` : "/>"}`;
    /** Имена стоят в столбце A, студенты начинаются со второй строки. */
    const addressOf = (place: ColumnPlace, row: number) => ({ column: columnLetters(order.indexOf(place) + 1), row: row + 2 });

    const write = (row: number, place: ColumnPlace) => {
        const { column, row: line } = addressOf(place, row);
        const address = `${column}${line}`;
        const style = styles.add({ bold: place === "total", fill: fillOf(row, place) });
        const content = cell(row, place);
        const { value, error } = result(row, place);
        if (isFormula(content)) {
            const isText = (at: ColumnPlace, r: number) => {
                const found = result(r, at).value;
                return typeof found === "string" && cellNumber(found) === null;
            };
            // Ошибочную формулу Excel счёл бы повреждением файла: она остаётся текстом
            if (error && error !== "zero") return text(address, toFileFormula(content, addressOf, isText), style);
            const formula = escape(toFileFormula(content, addressOf, isText).slice(1));
            return error
                ? `<c r="${address}" s="${style}" t="e"><f>${formula}</f><v>#DIV/0!</v></c>`
                : `<c r="${address}" s="${style}"><f>${formula}</f><v>${cellNumber(value) ?? 0}</v></c>`;
        }
        const number = cellNumber(content);
        return number === null ? text(address, String(content ?? ""), style) : `<c r="${address}" s="${style}"><v>${number}</v></c>`;
    };

    const head = styles.add({ bold: true, fill: HEADER_FILL });
    const corner = styles.add({ bold: true, fill: HEADER_FILL, left: true });
    const header = [student, ...order.map(title)];
    const rows = [
        `<row r="1">${header.map((name, index) => text(`${columnLetters(index)}1`, name, index ? head : corner)).join("")}</row>`,
        ...names.map((name, row) => `<row r="${row + 2}">${text(`A${row + 2}`, name, styles.add({ bold: true, fill: fillOf(row, "name"), left: true }))}${order.map(place => write(row, place)).join("")}</row>`),
    ];
    const widths = [Math.min(45, Math.max(...header.slice(0, 1).concat(names).map(name => name.length)) + 4), ...header.slice(1).map(name => Math.min(30, Math.max(9, name.length + 3)))];
    ["name", ...order].forEach((place, index) => {
        const width = chosen[place];
        if (width !== undefined) widths[index] = excelWidth(width);
    });
    const xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`;
    const main = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
    const office = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
    const packages = "http://schemas.openxmlformats.org/package/2006";
    const type = "application/vnd.openxmlformats-officedocument.spreadsheetml";
    return {
        "[Content_Types].xml": `${xml}<Types xmlns="${packages}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${type}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${type}.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${type}.styles+xml"/></Types>`,
        "_rels/.rels": `${xml}<Relationships xmlns="${packages}/relationships"><Relationship Id="rId1" Type="${office}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
        "xl/workbook.xml": `${xml}<workbook xmlns="${main}" xmlns:r="${office}"><sheets><sheet name="${escape(sheetTitle(sheet))}" sheetId="1" r:id="rId1"/></sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`,
        "xl/_rels/workbook.xml.rels": `${xml}<Relationships xmlns="${packages}/relationships"><Relationship Id="rId1" Type="${office}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${office}/styles" Target="styles.xml"/></Relationships>`,
        "xl/worksheets/sheet1.xml": `${xml}<worksheet xmlns="${main}"><sheetViews><sheetView workbookViewId="0"><pane xSplit="1" ySplit="1" topLeftCell="B2" activePane="bottomRight" state="frozen"/></sheetView></sheetViews><cols>${widths.map((width, index) => `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`).join("")}</cols><sheetData>${rows.join("")}</sheetData></worksheet>`,
        "xl/styles.xml": xml + styles.xml(),
    };
}

/** Готовый файл .xlsx. Библиотека нужна только чтобы его упаковать и загружается здесь. */
export async function exportTable(table: ExportedTable): Promise<Blob> {
    const { CFB } = await import("xlsx");
    const zip = CFB.utils.cfb_new();
    const encoder = new TextEncoder();
    for (const [path, content] of Object.entries(buildWorkbook(table))) CFB.utils.cfb_add(zip, `/${path}`, encoder.encode(content));
    const data: number[] = CFB.write(zip, { fileType: "zip", type: "array", compression: true });
    return new Blob([Uint8Array.from(data)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}
