import type { ColumnPlace, GradeTable, TableCell } from "@/types/grade-table";
import { cellKey } from "./cell-colors";
import { cellNumber, totalCell } from "./grade-table";
import { columnLetters } from "./sheet-colors";

/**
 * Формулы в ячейках. На экране ссылка выглядит как в Excel: A1. Хранится она как [столбец:строка],
 * поэтому перестановка столбцов её не ломает. [#]: ячейки, на которую ссылались, больше нет.
 */
export const LOST = "#REF!";

/** Что не так с формулой. */
export type FormulaError = "syntax" | "ref" | "cycle" | "zero";
export type CellResult = { value: TableCell; error?: FormulaError };

export const isFormula = (cell: TableCell | undefined): cell is string => typeof cell === "string" && cell.startsWith("=");

const STORED = /\[(?:#|(exam|total|\d{1,2}):(\$?)(\d{1,4}))\]/g;
/** А1 в украинской раскладке выглядит так же, как A1 в английской. */
const LOOKALIKE: Record<string, string> = { А: "A", В: "B", С: "C", Е: "E", Н: "H", І: "I", К: "K", М: "M", О: "O", Р: "P", Т: "T", Х: "X" };
const SHOWN = /(?<![\p{L}\d$])\$?([A-Za-zАВСЕНІКМОРТХавсенікмортх]{1,2})(\$?)(\d{1,4})(?![\p{L}\d(])/gu;

const toPlace = (text: string): ColumnPlace => text === "exam" || text === "total" ? text : Number(text);
const latin = (letters: string) => [...letters.toUpperCase()].map(letter => LOOKALIKE[letter] ?? letter).join("");

export const cellName = (order: readonly ColumnPlace[], place: ColumnPlace, row: number) => `${columnLetters(order.indexOf(place))}${row + 1}`;

/** Меняет ссылки в сохранённой формуле. null: ссылаться больше не на что. */
function mapRefs(formula: string, change: (place: ColumnPlace, row: number, fixed: string) => string | null) {
    return formula.replace(STORED, (ref, place?: string, fixed?: string, row?: string) =>
        place === undefined ? ref : change(toPlace(place), Number(row), fixed ?? "") ?? "[#]");
}

/** Формула, как её видит преподаватель. */
export const toShown = (formula: string, order: readonly ColumnPlace[]) =>
    mapRefs(formula, (place, row, fixed) => order.includes(place) ? `${columnLetters(order.indexOf(place))}${fixed}${row + 1}` : null).replaceAll("[#]", LOST);

/** Формула для хранения. Ссылка на несуществующий столбец остаётся текстом и считается ошибкой. */
export function toStored(text: string, order: readonly ColumnPlace[]) {
    const letters = order.map((_, index) => columnLetters(index));
    return text.trim().replaceAll(LOST, "[#]").replace(SHOWN, (ref: string, column: string, fixed: string, row: string) => {
        const place = order[letters.indexOf(latin(column))];
        return place === undefined || Number(row) < 1 ? ref : `[${place}:${fixed}${Number(row) - 1}]`;
    });
}

/** Часть набранной формулы. column: место столбца, на который она ссылается, null у остального текста. */
export type FormulaPart = { text: string; column: number | null };

/** Делит набранную формулу на ссылки и текст между ними: каждую ссылку красят в цвет её столбца. */
export function splitRefs(text: string, columnCount: number): FormulaPart[] {
    const letters = Array.from({ length: columnCount }, (_, index) => columnLetters(index));
    const parts: FormulaPart[] = [];
    let end = 0;
    for (const match of text.matchAll(SHOWN)) {
        const column = letters.indexOf(latin(match[1]));
        if (column < 0 || Number(match[3]) < 1) continue;
        if (match.index > end) parts.push({ text: text.slice(end, match.index), column: null });
        parts.push({ text: match[0], column });
        end = match.index + match[0].length;
    }
    return end < text.length ? [...parts, { text: text.slice(end), column: null }] : parts;
}

/** Дописывает незакрытые скобки в конце, как Excel. */
export function closeBrackets(text: string) {
    const count = (sign: string) => text.split(sign).length - 1;
    return text.trimEnd() + ")".repeat(Math.max(0, count("(") - count(")")));
}

/** Та же формула для другой строки, как при протягивании в Excel. Номер строки после $ не меняется. */
export const shiftRows = (formula: string, by: number) =>
    mapRefs(formula, (place, row, fixed) => fixed ? `[${place}:$${row}]` : row + by < 0 ? null : `[${place}:${row + by}]`);

/** Переносит ссылки на новые номера столбцов и строк. null: такого больше нет. */
export const moveRefs = (formula: string, column: (index: number) => ColumnPlace | null, row: (index: number) => number | null = index => index) =>
    mapRefs(formula, (place, index, fixed) => {
        const nextPlace = typeof place === "number" ? column(place) : place;
        const nextRow = row(index);
        return nextPlace === null || nextRow === null ? null : `[${nextPlace}:${fixed}${nextRow}]`;
    });

const RANGE = /\[(exam|total|\d{1,2}):(\$?\d{1,4})\]\s*:\s*\[(exam|total|\d{1,2}):(\$?\d{1,4})\]/g;

/**
 * Столбцы переставили: диапазон считает те же ячейки, что и раньше. Если его столбцы теперь
 * стоят не подряд, он делится на части: A1:C1 становится A1:B1;D1. Столбца в новом порядке нет:
 * диапазон сужается, а если в нём ничего не осталось, не меняется.
 */
export function keepRanges(formula: string, before: readonly ColumnPlace[], after: readonly ColumnPlace[]) {
    return formula.replace(RANGE, (range: string, from: string, top: string, to: string, bottom: string) => {
        const [left, right] = [before.indexOf(toPlace(from)), before.indexOf(toPlace(to))].sort((a, b) => a - b);
        if (left < 0) return range;
        const inside = new Set(before.slice(left, right + 1));
        const parts = after.flatMap((place, index) => inside.has(place) && !inside.has(after[index - 1]) ? [index] : []).map((start) => {
            const length = after.slice(start).findIndex(place => !inside.has(place));
            const end = length < 0 ? after.length - 1 : start + length - 1;
            return start === end && top === bottom ? `[${after[start]}:${top}]` : `[${after[start]}:${top}]:[${after[end]}:${bottom}]`;
        });
        return parts.join(";") || range;
    });
}

type Ref = { place: ColumnPlace; row: number };

/** Ячейка, которую выделяют мышью: вместе с именами студентов. */
export type CellRef = { place: ColumnPlace | "name"; row: number };

/** Прямоугольник между двумя ячейками: столбцы в том порядке, в каком они стоят на экране. */
export function cellsBetween<P extends ColumnPlace | "name">(a: { place: P; row: number }, b: { place: P; row: number }, order: readonly P[]) {
    const [left, right] = [order.indexOf(a.place), order.indexOf(b.place)].sort((x, y) => x - y);
    const [top, bottom] = [a.row, b.row].sort((x, y) => x - y);
    return Array.from({ length: bottom - top + 1 }, (_, index) => top + index)
        .flatMap(row => order.slice(left, right + 1).map(place => ({ place, row })));
}

/** Ячейки, на которые ссылается формула: при вводе они выделены. */
export function referencedCells(formula: string, order: readonly ColumnPlace[], rowCount: number) {
    const found = [...formula.matchAll(/\[(exam|total|\d{1,2}):\$?(\d{1,4})\](?:\s*:\s*\[(exam|total|\d{1,2}):\$?(\d{1,4})\])?/g)];
    return new Set(found.flatMap(([, place, row, endPlace, endRow]) => {
        const start = { place: toPlace(place), row: Number(row) };
        const end = endPlace === undefined ? start : { place: toPlace(endPlace), row: Number(endRow) };
        const inside = [start, end].every(ref => order.includes(ref.place) && ref.row < rowCount);
        return inside ? cellsBetween(start, end, order).map(ref => cellKey(ref.row, ref.place)) : [];
    }));
}

class Failure extends Error {
    constructor(readonly kind: FormulaError) {
        super(kind);
    }
}
const fail = (kind: FormulaError): never => {
    throw new Failure(kind);
};

const divide = (a: number, b: number) => b === 0 ? fail("zero") : a / b;
const sum = (list: number[]) => list.reduce((total, item) => total + item, 0);

/** Половина округляется от нуля, как в Excel. */
function round(value: number, digits: number) {
    if (!Number.isInteger(digits) || digits < 0 || digits > 6) fail("syntax");
    return Math.sign(value) * Math.round(Number((Math.abs(value) * 10 ** digits).toFixed(6))) / 10 ** digits;
}

/** one: значение как число, пустая ячейка и текст считаются нулём. list: только числа, как в SUM. */
type Arg = { one: () => number; list: () => number[] };
const all = (args: Arg[]) => args.flatMap(arg => arg.list());

export const FUNCTION_NAMES = ["SUM", "AVERAGE", "MIN", "MAX", "COUNT", "ROUND", "IF"] as const;
export type FunctionName = typeof FUNCTION_NAMES[number];

const FUNCTIONS: Record<FunctionName, (args: Arg[]) => number> = {
    SUM: args => sum(all(args)),
    AVERAGE: (args) => {
        const list = all(args);
        return divide(sum(list), list.length);
    },
    MIN: args => all(args).reduce((a, b) => Math.min(a, b), all(args)[0] ?? 0),
    MAX: args => all(args).reduce((a, b) => Math.max(a, b), all(args)[0] ?? 0),
    COUNT: args => all(args).length,
    ROUND: args => args.length > 2 ? fail("syntax") : round(args[0].one(), args[1]?.one() ?? 0),
    // Вторая ветка не считается: =IF(B1=0;0;A1/B1) не делит на ноль
    IF: args => args.length < 2 || args.length > 3 ? fail("syntax") : args[0].one() ? args[1].one() : args[2]?.one() ?? 0,
};
/** Названия из Excel на русском. На украинском они там английские. */
export const FUNCTION_ALIASES: Record<string, FunctionName> = { СУММ: "SUM", СУМА: "SUM", СРЗНАЧ: "AVERAGE", МИН: "MIN", МІН: "MIN", МАКС: "MAX", СЧЁТ: "COUNT", СЧЕТ: "COUNT", ОКРУГЛ: "ROUND", ЕСЛИ: "IF", ЯКЩО: "IF" };

const COMPARE: Record<string, (a: number, b: number) => boolean> = {
    "=": (a, b) => a === b,
    "<>": (a, b) => a !== b,
    "<": (a, b) => a < b,
    ">": (a, b) => a > b,
    "<=": (a, b) => a <= b,
    ">=": (a, b) => a >= b,
};

const TOKEN = /\s*(\[[^\]]*\]|\d+(?:[.,]\d+)?|\p{L}+|<=|>=|<>|[-+*/^%();:,=<>])\s*/uy;

function tokenize(source: string) {
    const tokens: string[] = [];
    TOKEN.lastIndex = 0;
    while (TOKEN.lastIndex < source.length) {
        const token = TOKEN.exec(source)?.[1];
        if (!token) return fail("syntax");
        tokens.push(token);
    }
    return tokens;
}

type Read = (ref: Ref) => number | null;

/** Считает формулу. Разбор и расчёт разделены: ненужная ветка IF только разбирается. */
function calculate(formula: string, order: readonly ColumnPlace[], read: Read) {
    const tokens = tokenize(formula.slice(1));
    let at = 0;
    const take = (...expected: string[]) => expected.includes(tokens[at]) ? tokens[at++] : null;
    const need = (token: string) => take(token) ?? fail("syntax");

    const readRef = (): Ref => {
        const [, place, , row] = new RegExp(`^${STORED.source}$`).exec(tokens[at++] ?? "") ?? fail("syntax");
        return place === undefined ? fail("ref") : { place: toPlace(place), row: Number(row) };
    };
    const isRef = () => tokens[at]?.startsWith("[");

    const primary = (): () => number => {
        if (take("(")) {
            const inner = compare();
            need(")");
            return inner;
        }
        if (isRef()) {
            const ref = readRef();
            return () => read(ref) ?? 0;
        }
        const token = tokens[at++] ?? fail("syntax");
        if (/^\d/.test(token)) return () => Number(token.replace(",", "."));
        const name = token.toUpperCase();
        const known = FUNCTION_NAMES.find(item => item === name) ?? (Object.hasOwn(FUNCTION_ALIASES, name) ? FUNCTION_ALIASES[name] : fail("syntax"));
        const run = FUNCTIONS[known];
        need("(");
        const args = [argument()];
        while (take(";", ",")) args.push(argument());
        need(")");
        return () => run(args);
    };
    const percent = () => {
        let value = primary();
        while (take("%")) {
            const inner = value;
            value = () => inner() / 100;
        }
        return value;
    };
    const unary = (): () => number => {
        const sign = take("-", "+");
        if (!sign) return percent();
        const value = unary();
        return sign === "-" ? () => -value() : value;
    };
    /** Действия одного порядка слева направо. */
    const chain = (next: () => () => number, signs: Record<string, (a: number, b: number) => number>) => () => {
        let value = next();
        for (let sign = take(...Object.keys(signs)); sign; sign = take(...Object.keys(signs))) {
            const [left, right, act] = [value, next(), signs[sign]];
            value = () => act(left(), right());
        }
        return value;
    };
    const power = chain(unary, { "^": (a, b) => a ** b });
    const product = chain(power, { "*": (a, b) => a * b, "/": divide });
    const addition = chain(product, { "+": (a, b) => a + b, "-": (a, b) => a - b });
    function compare(): () => number {
        const left = addition();
        const sign = take(...Object.keys(COMPARE));
        if (!sign) return left;
        const right = addition();
        return () => Number(COMPARE[sign](left(), right()));
    }
    function argument(): Arg {
        const start = at;
        if (isRef()) {
            const from = readRef();
            const to = take(":") ? readRef() : null;
            if (to) {
                return {
                    one: () => fail("syntax"),
                    list: () => {
                        // Проверяет, что оба конца на месте
                        read(from);
                        read(to);
                        return cellsBetween(from, to, order).flatMap(ref => read(ref) ?? []);
                    },
                };
            }
            if ([";", ",", ")"].includes(tokens[at])) return { one: () => read(from) ?? 0, list: () => [read(from) ?? []].flat() };
            at = start;
        }
        const value = compare();
        return { one: value, list: () => [value()] };
    }

    const value = compare();
    if (at < tokens.length) fail("syntax");
    const result = value();
    return Number.isFinite(result) ? Number(result.toFixed(6)) : fail("syntax");
}

/** Значения ячеек вместе с формулами и общим баллом. Оценка с сайта важнее балла за экзамен из файла. Каждая ячейка считается один раз, когда понадобится. */
export function evaluateTable({ rows, weights, order }: Pick<GradeTable, "rows" | "weights" | "order">, examOf: (row: number) => number | null) {
    const done = new Map<string, CellResult>();
    const busy = new Set<string>();

    const read: Read = ({ place, row }) => {
        if (!rows[row] || !order.includes(place)) return fail("ref");
        const { value, error } = get(row, place);
        return error ? fail(error) : cellNumber(value);
    };
    const compute = (row: number, place: ColumnPlace): TableCell => {
        if (place === "exam") return examOf(row) ?? cellNumber(rows[row].exam ?? null);
        const cell = place === "total" ? totalCell({ rows, weights }, row) : rows[row].cells[place];
        return isFormula(cell) ? calculate(cell, order, read) : cell;
    };
    function get(row: number, place: ColumnPlace): CellResult {
        const key = cellKey(row, place);
        const known = done.get(key);
        if (known) return known;
        if (busy.has(key)) return { value: null, error: "cycle" };
        busy.add(key);
        let result: CellResult;
        try {
            result = { value: compute(row, place) };
        }
        catch (error) {
            result = { value: null, error: error instanceof Failure ? error.kind : "syntax" };
        }
        busy.delete(key);
        done.set(key, result);
        return result;
    }
    return get;
}
