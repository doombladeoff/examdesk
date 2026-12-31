import type { ColumnWidths, GradeTable } from "@/types/grade-table";

/** Ширина столбца в пикселях. Уже наименьшей не поместится поле оценки. */
export const MIN_COLUMN_WIDTH = 80;
export const MAX_COLUMN_WIDTH = 1200;

export const clampWidth = (width: number) => Math.round(Math.min(MAX_COLUMN_WIDTH, Math.max(MIN_COLUMN_WIDTH, width)));

export const isColumnWidth = (width: unknown): width is number =>
    Number.isInteger(width) && width as number >= MIN_COLUMN_WIDTH && width as number <= MAX_COLUMN_WIDTH;

/** Есть ли в таблице такой столбец. name: имена студентов. */
export const isWidthPlace = (key: string, { order }: Pick<GradeTable, "order">) => key === "name" || order.some(place => String(place) === key);

/** null возвращает ширину по содержимому. */
export function applyWidths(widths: ColumnWidths, changes: Record<string, number | null>): ColumnWidths {
    return Object.fromEntries(Object.entries({ ...widths, ...changes }).filter((entry): entry is [string, number] => typeof entry[1] === "number"));
}

/** Переносит ширину на новые номера столбцов. null: столбца больше нет. */
export function moveWidths(widths: ColumnWidths, move: (column: number) => number | null): ColumnWidths {
    return Object.fromEntries(Object.entries(widths).flatMap(([key, width]) => {
        const column = Number(key);
        const place = Number.isInteger(column) ? move(column) : key;
        return place === null ? [] : [[place, width]];
    }));
}

/** Ширина для нового файла: столбцы узнаются по названиям. */
export const carryWidths = (previous: Pick<GradeTable, "columns" | "widths">, columns: readonly string[]) =>
    moveWidths(previous.widths, (column) => {
        const index = columns.indexOf(previous.columns[column]);
        return index < 0 ? null : index;
    });

/** Excel меряет ширину в знаках шрифта Calibri 11: знак 7 пикселей и 5 на отступы. */
export const excelWidth = (pixels: number) => Math.round((pixels - 5) / 7 * 100) / 100;
