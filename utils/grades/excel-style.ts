import type { XlsxCellBorderStyleInput, XlsxCellRange, XlsxCellStyleInput } from "@extend-ai/react-xlsx";

/** Форматы чисел в меню редактора. */
export const NUMBER_FORMATS = {
    general: "General",
    integer: "0",
    decimal: "0.00",
    percent: "0%",
    date: "dd.mm.yyyy",
    text: "@",
} as const;
export type NumberFormat = keyof typeof NUMBER_FORMATS;

export type BorderKind = "all" | "outside" | "bottom" | "top" | "left" | "right" | "none";
export type Side = "top" | "bottom" | "left" | "right";
const SIDES: readonly Side[] = ["top", "bottom", "left", "right"];

/** Оформление активной ячейки для панели. */
export type CellFormat = {
    bold: boolean;
    italic: boolean;
    underline: boolean;
    strikethrough: boolean;
    font: string;
    size: number;
    horizontal: string;
    vertical: string;
    wrap: boolean;
    /** null: формата нет в меню. */
    number: NumberFormat | null;
};

const group = (value: unknown) => (value && typeof value === "object" ? value : {}) as Record<string, unknown>;

/** Библиотека отдаёт стиль без типов, а у обычной ячейки его может не быть совсем. */
export function readFormat(style: unknown): CellFormat {
    const { font: rawFont, alignment: rawAlignment, numberFormat } = group(style);
    const font = group(rawFont);
    const alignment = group(rawAlignment);
    const { formatType, formatString, id } = group(numberFormat);
    const code = typeof formatString === "string" && formatString ? formatString : formatType === "builtin" ? { 0: "General", 1: "0", 2: "0.00", 9: "0%", 49: "@" }[Number(id)] : "General";
    return {
        bold: font.bold === true,
        italic: font.italic === true,
        underline: typeof font.underline === "string" && font.underline !== "none",
        strikethrough: font.strikethrough === true,
        font: typeof font.name === "string" && font.name ? font.name : "Calibri",
        size: typeof font.size === "number" ? font.size : 11,
        horizontal: typeof alignment.horizontal === "string" ? alignment.horizontal : "general",
        vertical: typeof alignment.vertical === "string" ? alignment.vertical : "bottom",
        wrap: alignment.wrapText === true,
        number: (Object.keys(NUMBER_FORMATS) as NumberFormat[]).find(key => NUMBER_FORMATS[key] === code) ?? null,
    };
}

export const rgb = (color: string) => ({ colorType: "rgb" as const, hex: color.slice(1).toUpperCase() });

export const numberStyle = (format: NumberFormat): XlsxCellStyleInput => ({
    numberFormat: format === "general" ? { formatType: "general" } : { formatType: "custom", formatString: NUMBER_FORMATS[format] },
});

/** Какие части выделения и как обвести. Внешняя рамка: по полоске с каждой стороны. */
export function borderPatches({ start, end }: XlsxCellRange, kind: BorderKind): { range: XlsxCellRange; style: XlsxCellStyleInput }[] {
    const top = Math.min(start.row, end.row);
    const bottom = Math.max(start.row, end.row);
    const left = Math.min(start.col, end.col);
    const right = Math.max(start.col, end.col);
    const area = (fromRow: number, fromCol: number, toRow: number, toCol: number): XlsxCellRange => ({ start: { row: fromRow, col: fromCol }, end: { row: toRow, col: toCol } });
    const patch = (sides: readonly Side[], style: "thin" | "none"): XlsxCellStyleInput => ({
        border: Object.fromEntries(sides.map(side => [side, style === "none" ? { style } : { style, color: rgb("#000000") }])) as XlsxCellBorderStyleInput,
    });
    if (kind === "all" || kind === "none") return [{ range: area(top, left, bottom, right), style: patch(SIDES, kind === "all" ? "thin" : "none") }];
    const edge = {
        top: area(top, left, top, right),
        bottom: area(bottom, left, bottom, right),
        left: area(top, left, bottom, left),
        right: area(top, right, bottom, right),
    };
    return (kind === "outside" ? SIDES : [kind]).map(side => ({ range: edge[side], style: patch([side], "thin") }));
}
