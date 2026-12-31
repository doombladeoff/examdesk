import type { ColumnPlace } from "@/types/grade-table";
import { FUNCTION_ALIASES, type FunctionName } from "./formula";

type Ref = { place: ColumnPlace; row: number };

/** Диапазон крупнее в ведомости не встречается, а в ячейку такая формула не поместится. */
const MAX_RANGE = 60;

const REF = String.raw`\$?([A-Z]{1,3})(\$?)(\d{1,5})`;
const FILE_REF = new RegExp(String.raw`(?<![\p{L}\d$!'\]])${REF}(?::${REF})?(?![\p{L}\d(!:])`, "gu");

const columnIndex = (letters: string) => [...letters].reduce((index, letter) => index * 26 + letter.charCodeAt(0) - 64, 0) - 1;

/**
 * Переводит формулу из файла в нашу запись. Диапазон становится списком ячеек: на сайте столбцы стоят
 * в другом порядке. toRef: какая это ячейка на сайте, "empty" для пустой ячейки вне таблицы, null для остальных.
 * null: в формуле есть то, чего на сайте нет.
 */
export function fromFileFormula(text: string, toRef: (row: number, column: number) => Ref | "empty" | null): string | null {
    let known = true;
    const write = (row: number, column: number, fixed: string) => {
        const ref = toRef(row, column);
        if (ref === null) known = false;
        return ref && ref !== "empty" ? [`[${ref.place}:${fixed}${ref.row}]`] : [];
    };
    // В файле аргументы всегда разделяет запятая, а дробную часть точка
    const formula = text.replace(/^=/, "").replaceAll(",", ";").replace(FILE_REF, (_, left: string, top$: string, top: string, right?: string, bottom$?: string, bottom?: string) => {
        const from = { row: Number(top) - 1, column: columnIndex(left) };
        const to = right === undefined ? from : { row: Number(bottom) - 1, column: columnIndex(right) };
        const size = (to.row - from.row + 1) * (to.column - from.column + 1);
        const refs = to.row < from.row || to.column < from.column || size > MAX_RANGE
            ? []
            : Array.from({ length: size }, (_, index) => {
                    const width = to.column - from.column + 1;
                    return write(from.row + Math.floor(index / width), from.column + index % width, bottom$ === undefined ? top$ : top$ && bottom$);
                }).flat();
        if (!refs.length) known = false;
        return refs.join(";");
    });
    return known ? `=${formula}` : null;
}

const TOKENS = /\[(?:#|(exam|total|\d{1,2}):(\$?)(\d{1,4}))\]|\d+(?:[.,]\d+)?|\p{L}+|\S/gu;
/** Эти функции сами пропускают текст в ячейках. */
const SKIPS_TEXT: readonly string[] = ["SUM", "AVERAGE", "MIN", "MAX", "COUNT"] satisfies FunctionName[];

/**
 * Наша формула в записи файла: английские функции, запятая между аргументами и точка в дробях.
 * Прочерк в ячейке у нас ноль, а Excel на нём выдаёт ошибку, поэтому такая ссылка берётся через N().
 */
export function toFileFormula(formula: string, addressOf: (place: ColumnPlace, row: number) => { column: string; row: number }, isText: (place: ColumnPlace, row: number) => boolean) {
    const tokens = [...formula.matchAll(TOKENS)];
    /** Функции, внутри которых сейчас находимся. Пусто: обычные скобки. */
    const inside: string[] = [];
    return tokens.map(([token, name, fixed, line], index) => {
        const [before, after] = [tokens[index - 1]?.[0], tokens[index + 1]?.[0]];
        if (token === "[#]") return "#REF!";
        if (name !== undefined) {
            const place = name === "exam" || name === "total" ? name : Number(name);
            const { column, row } = addressOf(place, Number(line));
            const address = `${column}${fixed}${row}`;
            const alone = ["(", ";", ","].includes(before) && [")", ";", ","].includes(after) && SKIPS_TEXT.includes(inside.at(-1) ?? "");
            return before === ":" || after === ":" || alone || !isText(place, Number(line)) ? address : `N(${address})`;
        }
        if (/^\d/.test(token)) return token.replace(",", ".");
        const known = FUNCTION_ALIASES[token.toUpperCase()] ?? token.toUpperCase();
        if (token === "(") inside.push(/^\p{L}/u.test(before ?? "") ? FUNCTION_ALIASES[before!.toUpperCase()] ?? before!.toUpperCase() : "");
        if (token === ")") inside.pop();
        return token === ";" ? "," : known;
    }).join("");
}
