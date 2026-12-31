import type { ColumnPlace } from "@/types/grade-table";
import { cellKey } from "./cell-colors";
import type { CellRef } from "./formula";

const clean = (text: string) => text.replace(/\s+/g, " ").trim();
const columnsOf = (order: readonly ColumnPlace[]): CellRef["place"][] => ["name", ...order];

/** Выделенные ячейки так, как их копирует Excel: столбцы через табуляцию, строки с новой строки. */
export function toClipboard(cells: readonly CellRef[], order: readonly ColumnPlace[], text: (cell: CellRef) => string) {
    const places = columnsOf(order).filter(place => cells.some(cell => cell.place === place));
    const rows = [...new Set(cells.map(({ row }) => row))].sort((a, b) => a - b);
    const has = new Set(cells.map(({ row, place }) => cellKey(row, place)));
    return rows.map(row => places.map(place => has.has(cellKey(row, place)) ? clean(text({ row, place })) : "").join("\t")).join("\n");
}

/**
 * Что записать после вставки. Одно значение встаёт во все выделенные ячейки, таблица ложится от левой верхней.
 * Оценку за экзамен вставка не меняет: она хранится отдельно. Пустым имя не бывает.
 */
export function pasteCells(text: string, cells: readonly CellRef[], order: readonly ColumnPlace[], rowCount: number): Record<string, string | null> {
    const grid = text.replace(/\r?\n$/, "").split(/\r?\n/).map(line => line.split("\t").map(clean));
    const places = columnsOf(order);
    const top = Math.min(...cells.map(({ row }) => row));
    const left = Math.min(...cells.map(({ place }) => places.indexOf(place)));
    const single = grid.length === 1 && grid[0].length === 1;
    const found = single
        ? cells.map(cell => ({ ...cell, value: grid[0][0] }))
        : grid.flatMap((line, row) => line.map((value, column) => ({ row: top + row, place: places[left + column], value })));
    return Object.fromEntries(found.flatMap(({ row, place, value }) =>
        place === undefined || place === "exam" || row >= rowCount || (place === "name" && !value) ? [] : [[cellKey(row, place), value || null]]));
}
