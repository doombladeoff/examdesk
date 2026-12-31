import type { CellColor, ColumnPlace, GradeTable, TableCell, TableRow, TableSheet, TableWeights } from "@/types/grade-table";
import { cellKey } from "./cell-colors";
import { fromFileFormula } from "./file-formula";
import { evaluateTable, isFormula } from "./formula";
import { columnLetters } from "./sheet-colors";

export const MAX_TABLE_ROWS = 1000;
export const MAX_TABLE_COLUMNS = 40;
export const MAX_TABLE_TEXT = 300;
/** Сохранённая формула длиннее набранной: ссылка A1 хранится как [exam:0]. */
export const MAX_FORMULA = 1500;
export const MAX_COLUMN_NAME = 60;
/** Заголовок таблицы ищется в первых строках: выше него бывают пояснения. */
const HEADER_ROWS = 15;
/** С чего начинается расчёт: сумма за семестр и экзамен. Дальше их меняет преподаватель. */
const SEMESTER_WEIGHT = 0.6;
const EXAM_WEIGHT = 0.4;

const FULL_NAME = /^(студент(ка|и)?|піб|п\.?\s?і\.?\s?б\.?|фио|ф\.?\s?и\.?\s?о\.?|student|name|full name)$/i;
const SURNAME = /^(прізвище|фамилия|surname|last name)/i;
const FIRST_NAME = /^(ім.?я|имя|first name)/i;
const NUMBER = /^(№|#|n|no\.?|№\s?з\/п)$/i;
const TOTAL = /^(сума|сумма|разом|всього|итого|total|sum)$/i;
/** Столбцы файла, которые на сайте уже есть. */
const EXAM_COLUMN = /^(оцінка за |оценка за )?(екз|екзамен|іспит|экз|экзамен|exam)\.?$/i;
const TOTAL_COLUMN = /^(разом|всього|усього|итого|всего|total)\.?:?$/i;
const WEIGHTED_TOTAL = /^(сума|сумма|sum|разом|всього|усього|итого|всего|total)?\s*[*×xх]\s*0[.,]/i;
export const siteColumn = (name: string) => EXAM_COLUMN.test(name) ? "exam" : TOTAL_COLUMN.test(name) ? "total" : null;
/** Строки с пределами оценок стоят среди студентов. */
const LIMITS = /^(максимум|мінімум|минимум|макс|мін|мин|max|min)/i;

const toText = (value: unknown) => typeof value === "string" ? value.replace(/\s+/g, " ").trim() : typeof value === "number" ? String(value) : "";

function toCell(value: unknown): TableCell {
    // Excel хранит 47,7 как 47,699999999999996
    if (typeof value === "number") return Number.isFinite(value) ? Number(value.toFixed(6)) : null;
    return toText(value).slice(0, MAX_TABLE_TEXT) || null;
}

/** Имя человека, а не сноска под таблицей. */
const isPerson = (name: string) => /^[\p{L}'’ʼ`.() -]{2,120}$/u.test(name) && name.split(" ").length <= 5 && !LIMITS.test(name);

type FillAt = (row: number, column: number) => CellColor | null;
/** Формулы листа. start: ячейка листа, с которой начинаются прочитанные строки. */
type FileFormulas = { start: { r: number; c: number }; at: (row: number, column: number) => string | undefined };

/** Находит в листе заголовок и студентов. null: столбца с именами или студентов нет. */
export function readTableSheet(sheet: string, source: readonly (readonly unknown[])[], fillAt: FillAt = () => null, formulas?: FileFormulas): TableSheet | null {
    const top = source.slice(0, HEADER_ROWS);
    const start = top.findIndex(row => row.some(cell => FULL_NAME.test(toText(cell)) || SURNAME.test(toText(cell))));
    if (start < 0) return null;
    // Пустые ячейки в начале строки библиотека может оставить дырами в массиве
    const header = Array.from(source[start], toText);
    const surname = header.findIndex(cell => SURNAME.test(cell));
    const names = surname < 0
        ? [header.findIndex(cell => FULL_NAME.test(cell))]
        : [surname, header.findIndex(cell => FIRST_NAME.test(cell))].filter(index => index >= 0);
    const number = header.findIndex(cell => NUMBER.test(cell));

    const people = source.slice(start + 1).flatMap((cells, offset) => {
        const name = names.map(index => toText(cells[index])).filter(Boolean).join(" ");
        // Если студенты пронумерованы, строка без номера не студент
        return isPerson(name) && (number < 0 || toText(cells[number])) ? [{ name, cells, line: start + 1 + offset }] : [];
    });
    const width = Math.max(header.length, ...people.map(({ cells }) => cells.length));
    const used = Array.from({ length: width }, (_, index) => index).filter(index =>
        index !== number && !names.includes(index) && (header[index] || people.some(({ cells }) => toCell(cells[index]) !== null)));
    if (!people.length || people.length > MAX_TABLE_ROWS || !used.length || used.length > MAX_TABLE_COLUMNS) return null;

    // Экзамен и общий балл не повторяются. «Разом» до экзамена или до «Разом × 0,6» это сумма за семестр: она остаётся в своём столбце
    const exam = used.findLast(index => siteColumn(header[index] ?? "") === "exam") ?? -1;
    const total = used.findLast(index => index > exam && !header.slice(index + 1).some(name => WEIGHTED_TOTAL.test(name)) && siteColumn(header[index] ?? "") === "total") ?? -1;
    const own = used.filter(index => index !== exam && index !== total);
    const site = ([["exam", exam], ["total", total]] as const).filter(([, index]) => index >= 0);

    /** Ячейки с формулами из файла пересчитываются сами. Формула, которая даёт другое число, не переносится: остаётся значение. */
    function withFormulas() {
        const { start: offset, at } = formulas!;
        const places = new Map<number, ColumnPlace>([...own.map((index, column) => [index, column] as const), ...site.map(([place, index]) => [index, place] as const)]);
        const lines = new Map(people.map(({ line }, row) => [line, row]));
        const take = (row: number, index: number, value: TableCell): TableCell => {
            const text = cellNumber(value) === null ? undefined : at(people[row].line, index);
            const formula = text && fromFileFormula(text, (r, c) => {
                const [line, column] = [r - offset.r, c - offset.c];
                const [place, student] = [places.get(column), lines.get(line)];
                if (place !== undefined && student !== undefined) return { place, row: student };
                return line >= 0 && column >= 0 && toCell(source[line]?.[column]) === null ? "empty" : null;
            });
            return formula && formula.length <= MAX_TABLE_TEXT ? formula : value;
        };
        const order: ColumnPlace[] = [...own.keys(), "exam", "total"];
        let found = rows.map((row, index): TableRow => ({
            ...row,
            cells: row.cells.map((cell, column) => take(index, own[column], cell)),
            ...row.total !== undefined && { total: take(index, total, row.total) },
        }));
        // Вернувшееся значение меняет и те формулы, которые на него ссылаются: проверка идёт, пока все не сойдутся
        for (let changed = true; changed;) {
            changed = false;
            const result = evaluateTable({ rows: found, weights: { columns: [], exam: null }, order }, () => null);
            const check = (row: number, place: number | "total", now: TableCell, before: TableCell) => {
                if (now === before) return now;
                const value = cellNumber(result(row, place).value);
                if (value !== null && Math.abs(value - cellNumber(before)!) < 0.0001) return now;
                changed = true;
                return before;
            };
            found = found.map((row, index) => ({
                ...row,
                cells: row.cells.map((cell, column) => check(index, column, cell, rows[index].cells[column])),
                ...row.total !== undefined && { total: check(index, "total", row.total, rows[index].total!) },
            }));
        }
        return found;
    }
    const rows = people.map(({ name, cells }): TableRow => ({
        name,
        email: null,
        cells: own.map(index => toCell(cells[index])),
        ...Object.fromEntries(site.map(([place, index]) => [place, toCell(cells[index])] as const).filter(([, cell]) => cell !== null)),
    }));

    return {
        sheet: sheet.slice(0, MAX_TABLE_TEXT),
        columns: own.map(index => (header[index] || columnLetters(index)).slice(0, MAX_TABLE_TEXT)),
        rows: formulas ? withFormulas() : rows,
        colors: Object.fromEntries(people.flatMap(({ line }, row) => [
            [cellKey(row, "name"), fillAt(line, names[0])] as const,
            ...own.map((index, column) => [cellKey(row, column), fillAt(line, index)] as const),
            ...site.map(([place, index]) => [cellKey(row, place), fillAt(line, index)] as const),
        ]).filter((entry): entry is [string, CellColor] => entry[1] !== null)),
    };
}

const nameWords = (name: string) => name.toLowerCase().replace(/['’ʼ`]/g, "").replaceAll("ё", "е").split(/[^\p{L}]+/u).filter(Boolean);

/** Одно имя целиком входит в другое: порядок слов и отчество не важны. */
function isSameName(a: readonly string[], b: readonly string[]) {
    const [short, long] = a.length < b.length ? [a, b] : [b, a];
    return short.length > 1 && short.every(word => long.includes(word));
}

/** Находит студентов проведения по имени. Однофамильцев с тем же именем не угадывает: их выберет преподаватель. */
export function matchStudents(rows: readonly TableRow[], students: readonly { name: string; email: string }[]): TableRow[] {
    const known = students.map(({ name, email }) => ({ email, words: nameWords(name) }));
    const found = rows.map(({ name }) => {
        const words = nameWords(name);
        const same = known.filter(student => isSameName(words, student.words));
        return same.length === 1 && same[0].email ? same[0].email : null;
    });
    return rows.map((row, i) => ({ ...row, email: found.filter(email => email === found[i]).length === 1 ? found[i] : null }));
}

/** Число в ячейке. null: пусто, прочерк или текст. */
export function cellNumber(cell: TableCell) {
    if (typeof cell === "number") return cell;
    const text = cell?.trim();
    return text && /^-?\d+([.,]\d+)?$/.test(text) ? Number(text.replace(",", ".")) : null;
}

/** Столбцы, в которых есть что считать. */
export const numericColumns = ({ columns, rows }: Pick<TableSheet, "columns" | "rows">) =>
    columns.map((_, index) => rows.some(({ cells }) => isFormula(cells[index]) || cellNumber(cells[index]) !== null));

/** Начальные коэффициенты. Файл загрузили заново: у столбцов с прежними названиями они остаются. */
export function initialWeights(table: Pick<TableSheet, "columns" | "rows">, previous?: { columns: string[]; weights: TableWeights } | null): TableWeights {
    if (previous) {
        const left = previous.columns.map((name, index) => ({ name, weight: previous.weights.columns[index] ?? null }));
        return {
            columns: table.columns.map((name) => {
                const index = left.findIndex(item => item.name === name);
                return index < 0 ? null : left.splice(index, 1)[0].weight;
            }),
            exam: previous.weights.exam,
        };
    }
    const numeric = numericColumns(table);
    // Сумма уже умножена в файле: в таких журналах общий балл равен этому столбцу плюс экзамен
    const weighted = table.columns.findIndex((name, index) => numeric[index] && WEIGHTED_TOTAL.test(name));
    if (weighted >= 0) return { columns: table.columns.map((_, index) => index === weighted ? 1 : null), exam: 1 };
    const total = table.columns.findIndex((name, index) => numeric[index] && TOTAL.test(name));
    return { columns: table.columns.map((_, index) => index === total ? SEMESTER_WEIGHT : null), exam: EXAM_WEIGHT };
}

/** Общий балл строки: введённый преподавателем или формула по коэффициентам, например =A1*0,6+E1*0,4. */
export function totalCell({ rows, weights }: Pick<GradeTable, "rows" | "weights">, row: number): TableCell {
    const { total } = rows[row];
    if (total !== undefined) return total;
    const parts = [...weights.columns.map((weight, place) => ({ place, weight })), { place: "exam", weight: weights.exam }]
        .flatMap(({ place, weight }) => weight === null ? [] : [`[${place}:${row}]${weight === 1 ? "" : `*${String(weight).replace(".", ",")}`}`]);
    return `=${parts.join("+") || 0}`;
}
