import { FUNCTION_ALIASES, FUNCTION_NAMES, type FunctionName } from "./formula";

export type FormulaHint =
    /** Формула только начата. */
    | { kind: "start" }
    /** Набирают название функции: start и end показывают, где оно в тексте. */
    | { kind: "functions"; names: FunctionName[]; start: number; end: number }
    /** Курсор внутри скобок функции. index: какое по счёту значение вводят. */
    | { kind: "arguments"; name: FunctionName; index: number };

const isFunction = (name: string): name is FunctionName => FUNCTION_NAMES.includes(name as FunctionName);

/** Функция, в скобках которой стоит курсор. */
function enclosing(text: string) {
    const open: { name: string; index: number }[] = [];
    for (const [, name, sign] of text.matchAll(/(\p{L}*)\s*([();,])/gu)) {
        if (sign === "(") open.push({ name: name.toUpperCase(), index: 0 });
        else if (sign === ")") open.pop();
        else if (open.length) open[open.length - 1].index++;
    }
    const last = open.findLast(({ name }) => name);
    const name = last && (FUNCTION_ALIASES[last.name] ?? last.name);
    return name && isFunction(name) ? { name, index: last.index } : null;
}

/** Что подсказать, когда курсор стоит в этом месте формулы. */
export function findHint(text: string, caret: number): FormulaHint | null {
    const before = text.slice(0, caret);
    if (!before.startsWith("=")) return null;
    if (before.trim() === "=" && text.trim() === "=") return { kind: "start" };

    const typed = /(?<![\p{L}\d$])\p{L}+$/u.exec(before)?.[0].toUpperCase();
    // Дальше идёт буква, цифра или скобка: это середина слова, адрес ячейки или готовая функция
    if (typed && !/^[\p{L}\d(]/u.test(text.slice(caret))) {
        const aliases = Object.entries(FUNCTION_ALIASES).filter(([alias]) => alias.startsWith(typed)).map(([, name]) => name);
        const names = FUNCTION_NAMES.filter(name => name.startsWith(typed) || aliases.includes(name));
        if (names.length) return { kind: "functions", names, start: caret - typed.length, end: caret };
    }
    // Запятая между цифрами отделяет дробную часть, а не значения
    const inside = enclosing(before.replace(/(\d),(?=\d)/g, "$1."));
    return inside && { kind: "arguments", ...inside };
}

/**
 * Место для ссылки на ячейку, которую выбрали мышью. empty: здесь её не хватает, как в «=A1+». after: перед курсором
 * уже есть значение, другую ячейку можно добавить через знак. null: сразу за курсором стоит значение, как в «=A1+|B1».
 */
export function placeForCell(before: string, after: string) {
    if (/^\s*[\p{L}\d$(#]/u.test(after)) return null;
    return /[=(;,+\-*/^:<>]\s*$/.test(before) ? "empty" : "after";
}
