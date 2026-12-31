import type { CellColor, CellColors, PaletteColor, TableSheet } from "@/types/grade-table";
import { personKey } from "./table-columns";

export const CELL_COLORS = ["red", "orange", "yellow", "green", "blue", "purple"] as const satisfies readonly PaletteColor[];

/** Оттенок выделения столбца по его месту в таблице. Золотой угол: соседние столбцы не похожи, а оттенки не повторяются. */
export const pickHue = (index: number) => Math.round((255 + index * 137.5) % 360);

/** Столбцы, которых нет в файле: их добавляет сайт. */
const OWN_COLUMNS = ["name", "exam", "total"];

/** Ячейка: номер строки и номер столбца файла или название своего столбца. */
export const cellKey = (row: number, column: number | "name" | "exam" | "total") => `${row}:${column}`;

export const isPaletteColor = (value: unknown): value is PaletteColor => CELL_COLORS.includes(value as PaletteColor);
export const isCellColor = (value: unknown): value is CellColor => isPaletteColor(value) || (typeof value === "string" && /^#[\da-f]{6}$/.test(value));

export function isCellKey(key: string, { rows, columns }: Pick<TableSheet, "rows" | "columns">) {
    const [, row, column] = /^(\d{1,4}):(\w{1,5})$/.exec(key) ?? [];
    if (!row || cellKey(Number(row), column as "name") !== key || Number(row) >= rows.length) return false;
    return OWN_COLUMNS.includes(column) || (String(Number(column)) === column && Number(column) < columns.length);
}

/** Применяет изменения. null убирает цвет. */
export function applyColors(colors: CellColors, changes: Record<string, CellColor | null>): CellColors {
    return Object.fromEntries(Object.entries({ ...colors, ...changes }).filter((entry): entry is [string, CellColor] => entry[1] !== null));
}

/**
 * Цвета для нового файла: его собственные, а поверх них выбранные на сайте. Те остаются
 * у того же студента в столбце с тем же названием.
 */
export function carryColors(previous: TableSheet, next: TableSheet): CellColors {
    const only = (list: string[], value: string) => list.filter(item => item === value).length === 1 ? list.indexOf(value) : -1;
    const people = next.rows.map(personKey);
    const own = Object.entries(previous.colors).filter(([, color]) => isPaletteColor(color));
    return { ...next.colors, ...Object.fromEntries(own.flatMap(([key, color]) => {
        const [row, column] = key.split(":");
        const nextRow = only(people, personKey(previous.rows[Number(row)]));
        const added = OWN_COLUMNS.includes(column);
        const nextColumn = added ? -1 : only(next.columns, previous.columns[Number(column)]);
        return nextRow < 0 || (!added && nextColumn < 0) ? [] : [[`${nextRow}:${added ? column : nextColumn}`, color]];
    })) };
}
