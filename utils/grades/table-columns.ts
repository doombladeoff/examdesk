import type { CellColors, ColumnPlace, GradeTable, TableCell, TableRow, TableSheet } from "@/types/grade-table";
import { moveWidths } from "./column-widths";
import { isFormula, keepRanges, moveRefs, shiftRows } from "./formula";
import { siteColumn, totalCell } from "./grade-table";

/** С чего начинается version таблицы, в которой пока только студенты и нет ни одного столбца. */
export const ROSTER_VERSION = "roster-";

/** Свои столбцы стоят последними. */
export const isOwnColumn = ({ columns, added }: Pick<GradeTable, "columns" | "added">, index: number) =>
    Number.isInteger(index) && index >= columns.length - added && index < columns.length;

/** Название свободно: по нему столбец узнаётся в формуле и после загрузки нового файла. */
export const isFreeName = (columns: readonly string[], name: string, except = -1) =>
    columns.every((item, index) => index === except || item.toLowerCase() !== name.toLowerCase());

export const defaultOrder = (count: number): ColumnPlace[] => [...Array.from({ length: count }, (_, index) => index), "exam", "total"];

/** Каждый столбец таблицы стоит в порядке ровно один раз. */
export const isOrder = (order: unknown, count: number): order is ColumnPlace[] =>
    Array.isArray(order) && order.length === count + 2 && defaultOrder(count).every(place => order.includes(place));

/** Ставит столбец перед тем, который сейчас на месте to. */
export function moveColumn(order: readonly ColumnPlace[], place: ColumnPlace, to: number): ColumnPlace[] {
    const from = order.indexOf(place);
    const target = Math.min(Math.max(to, 0), order.length);
    const rest = order.filter(item => item !== place);
    rest.splice(target > from ? target - 1 : target, 0, place);
    return rest;
}

/** Порядок для нового файла: знакомые столбцы на прежних местах, новые рядом с соседями по файлу. */
export function carryOrder(previous: Pick<GradeTable, "columns" | "order">, columns: readonly string[]): ColumnPlace[] {
    const order = previous.order.flatMap((place): ColumnPlace[] => {
        if (typeof place !== "number") return [place];
        const index = columns.indexOf(previous.columns[place]);
        return index < 0 ? [] : [index];
    }).filter((place, index, list) => list.indexOf(place) === index);
    columns.forEach((_, index) => {
        if (!order.includes(index)) order.splice(order.indexOf(index - 1) + 1, 0, index);
    });
    return order;
}

/** Новый столбец встаёт перед оценкой за экзамен. */
export function addColumn(table: GradeTable, name: string): GradeTable {
    return {
        ...table,
        columns: [...table.columns, name],
        source: [...table.source, name],
        rows: table.rows.map(row => ({ ...row, cells: [...row.cells, null] })),
        weights: { ...table.weights, columns: [...table.weights.columns, null] },
        added: table.added + 1,
        order: table.order.flatMap(place => place === "exam" ? [table.columns.length, place] : [place]),
    };
}

/** Столбец файла или свой. Экзамен и общий балл добавляет сайт: они не удаляются. */
export const isTableColumn = ({ columns }: Pick<GradeTable, "columns">, index: number) => Number.isInteger(index) && index >= 0 && index < columns.length;

/**
 * Убирает столбец. Номера следующих за ним сдвигаются, поэтому сдвигаются и цвета, и ссылки в формулах.
 * Общий балл, который считался по этому столбцу, показывает ошибку, а не молча меняется.
 */
export function removeColumn(table: GradeTable, column: number): GradeTable {
    const without = <T>(list: readonly T[]) => list.filter((_, index) => index !== column);
    const left = table.order.filter(place => place !== column);
    const counted = (table.weights.columns[column] ?? null) !== null;
    const move = (cell: TableCell) => isFormula(cell) ? moveRefs(keepRanges(cell, table.order, left), index => index === column ? null : index > column ? index - 1 : index) : cell;
    const colors: CellColors = Object.fromEntries(Object.entries(table.colors).flatMap(([key, color]) => {
        const [row, place] = key.split(":");
        const index = Number(place);
        if (index === column) return [];
        return [[index > column ? `${row}:${index - 1}` : key, color]];
    }));
    return {
        ...table,
        columns: without(table.columns),
        source: without(table.source),
        rows: table.rows.map((row, index) => ({
            ...row,
            cells: without(row.cells).map(move),
            ...(row.total !== undefined || counted) && { total: move(totalCell(table, index)) },
        })),
        weights: { ...table.weights, columns: without(table.weights.columns) },
        colors,
        widths: moveWidths(table.widths, index => index === column ? null : index > column ? index - 1 : index),
        added: isOwnColumn(table, column) ? table.added - 1 : table.added,
        order: left.map(place => typeof place === "number" && place > column ? place - 1 : place),
    };
}

/** Сколько формул потеряют ссылку, если удалить столбец. */
export function countBroken(table: GradeTable, column: number) {
    const lost = (cell: TableCell | undefined) => isFormula(cell) ? cell.split("[#]").length : 0;
    const before = table.rows.map((row, index) => [...row.cells.filter((_, place) => place !== column), totalCell(table, index)]);
    const after = removeColumn(table, column);
    return after.rows.reduce((sum, row, index) => sum + [...row.cells, totalCell(after, index)].filter((cell, place) => lost(cell) > lost(before[index][place])).length, 0);
}

/** Меняет название. У своего столбца прежнее не нужно, а по названию из файла столбец узнаётся при новой загрузке. */
export function renameColumn(table: GradeTable, place: ColumnPlace, name: string): GradeTable {
    if (typeof place !== "number") return { ...table, labels: { ...table.labels, [place]: name } };
    const rename = (list: readonly string[]) => list.map((item, index) => index === place ? name : item);
    return { ...table, columns: rename(table.columns), source: isOwnColumn(table, place) ? rename(table.source) : table.source };
}

/** Названия для нового файла: переименованные раньше столбцы сохраняют своё имя. */
export function carryNames(previous: Pick<GradeTable, "columns" | "source">, columns: readonly string[]) {
    const left = previous.source.map((source, index) => ({ source, name: previous.columns[index] }));
    return columns.map((column) => {
        const index = left.findIndex(({ source }) => source === column);
        return index < 0 ? column : left.splice(index, 1)[0].name;
    });
}

/** Один и тот же студент в разных файлах: по почте, а без неё по имени. */
export const personKey = ({ email, name }: TableRow) => email ?? name;

/** Формула общего балла, одинаковая у всех студентов, для первой строки. undefined: у каждого своя или её не меняли. */
function sharedTotal(rows: readonly TableRow[]) {
    const first = rows[0]?.total;
    return isFormula(first) && !first.includes("$") && rows.every(({ total }, index) => total === shiftRows(first, index)) ? first : undefined;
}

/** Переносит свои столбцы и общий балл в новый файл. Балл из самого файла важнее. Столбец, который теперь есть в самом файле, берётся из него. */
export function carryColumns(previous: GradeTable, next: TableSheet): TableSheet & { added: number } {
    const own = previous.columns.map((name, index) => ({ name, index }))
        .filter(({ name, index }) => isOwnColumn(previous, index) && isFreeName(next.columns, name));
    const people = next.rows.map(personKey);
    // Две строки с одним именем: чьё это значение, неизвестно
    const find = (row: TableRow) => people.filter(key => key === personKey(row)).length === 1
        ? previous.rows.find(item => personKey(item) === personKey(row))
        : undefined;
    const columns = [...next.columns, ...own.map(({ name }) => name)];
    // Формулы ссылаются на те же столбцы и на тех же студентов, если они есть в новом файле
    const known = (list: string[], value: string) => list.filter(item => item === value).length === 1 ? list.indexOf(value) : null;
    const newColumn = (index: number) => known(columns, previous.columns[index]) ?? siteColumn(previous.columns[index]);
    const newRow = (index: number) => previous.rows[index] ? known(people, personKey(previous.rows[index])) : null;
    const carry = (cell: TableCell = null) => isFormula(cell) ? moveRefs(cell, newColumn, newRow) : cell;
    const shared = sharedTotal(previous.rows);
    return {
        ...next,
        columns,
        rows: next.rows.map((row, index) => {
            const before = find(row);
            // Нового студента считаем так же, как остальных
            const total = row.total !== undefined ? row.total : before ? before.total === undefined ? undefined : carry(before.total) : shared && moveRefs(shiftRows(shared, index), newColumn);
            return {
                ...row,
                cells: [...row.cells, ...own.map(({ index }) => carry(before?.cells[index]))],
                ...total !== undefined && { total },
            };
        }),
        added: own.length,
    };
}
