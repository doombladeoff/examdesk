/** Значение ячейки листа. null: пусто. */
type CellValue = number | string | null;
type FileColor = { rgb?: string; theme?: number; tint?: number };

export type Fill = `#${string}`;

const decode = (text: string) => text
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&apos;/g, "'").replace(/&amp;/g, "&");
const attribute = (tag: string, name: string) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];

/** Цвета темы файла в том порядке, в котором на них ссылаются ячейки. */
export function readThemeColors(xml: string): string[] {
    const scheme = /<a:clrScheme[\s\S]*?<\/a:clrScheme>/.exec(xml)?.[0] ?? "";
    const color = (name: string) => {
        const body = new RegExp(`<a:${name}>([\\s\\S]*?)</a:${name}>`).exec(scheme)?.[1] ?? "";
        return /<a:srgbClr val="([\da-f]{6})"/i.exec(body)?.[1] ?? /lastClr="([\da-f]{6})"/i.exec(body)?.[1] ?? "";
    };
    return ["lt1", "dk1", "lt2", "dk2", "accent1", "accent2", "accent3", "accent4", "accent5", "accent6"].map(color);
}

/** Цвет из файла в виде #rrggbb. null: цвета нет или он белый, то есть обычный фон листа. */
export function toFill(color: FileColor | undefined, theme: readonly string[]): Fill | null {
    // Готовый цвет уже учитывает оттенок. Иногда перед ним стоит прозрачность: ffrrggbb
    const ready = color?.rgb?.slice(-6);
    const base = ready ?? theme[color?.theme ?? -1];
    if (!base || !/^[\da-f]{6}$/i.test(base)) return null;
    const tint = ready ? 0 : color?.tint ?? 0;
    const hex = [0, 2, 4].map((index) => {
        const channel = parseInt(base.slice(index, index + 2), 16);
        const value = tint < 0 ? channel * (1 + tint) : channel + (255 - channel) * tint;
        return Math.round(value).toString(16).padStart(2, "0");
    }).join("");
    return hex === "ffffff" ? null : `#${hex}`;
}

function columnIndex(letters: string) {
    return [...letters].reduce((index, letter) => index * 26 + letter.charCodeAt(0) - 64, 0) - 1;
}

/** Диапазон вида C4:I26. Номера с нуля. */
function parseRange(text: string) {
    const [, left, top, right = left, bottom = top] = /^\$?([A-Z]+)\$?(\d+)(?::\$?([A-Z]+)\$?(\d+))?$/.exec(text) ?? [];
    return left ? { left: columnIndex(left), top: Number(top) - 1, right: columnIndex(right), bottom: Number(bottom) - 1 } : null;
}

/** Сравнение как в Excel: пустая ячейка рядом с числом равна нулю, а текст больше любого числа. */
function compare(a: CellValue, b: CellValue) {
    const left = a ?? (typeof b === "string" ? "" : 0);
    const right = b ?? (typeof a === "string" ? "" : 0);
    if (typeof left === "number" && typeof right === "number") return left - right;
    if (typeof left === "string" && typeof right === "string") return left.toLowerCase().localeCompare(right.toLowerCase());
    return typeof left === "string" ? 1 : -1;
}

const TESTS: Record<string, (order: number) => boolean> = {
    "<": order => order < 0,
    "<=": order => order <= 0,
    ">": order => order > 0,
    ">=": order => order >= 0,
    "=": order => order === 0,
    "<>": order => order !== 0,
};
const OPERATORS: Record<string, string> = {
    lessThan: "<",
    lessThanOrEqual: "<=",
    greaterThan: ">",
    greaterThanOrEqual: ">=",
    equal: "=",
    notEqual: "<>",
};

type ValueAt = (row: number, column: number) => CellValue;

/**
 * Цвета условного форматирования: библиотека таблиц его не читает. Поддерживаются правила,
 * которые сравнивают две ячейки или ячейку с числом: C4<C$3, «меньше 60», «между 0 и 35».
 */
export function readConditionalFills(sheetXml: string, stylesXml: string, theme: readonly string[], valueAt: ValueAt) {
    const styles = /<dxfs[\s\S]*?<\/dxfs>/.exec(stylesXml)?.[0].match(/<dxf>[\s\S]*?<\/dxf>|<dxf\/>/g) ?? [];
    const fills = styles.map((style) => {
        const fill = /<fill>[\s\S]*?<\/fill>/.exec(style)?.[0] ?? "";
        const tag = /<bgColor[^>]*>/.exec(fill)?.[0] ?? /<fgColor[^>]*>/.exec(fill)?.[0] ?? "";
        const index = attribute(tag, "theme");
        return toFill({ rgb: attribute(tag, "rgb"), theme: index ? Number(index) : undefined, tint: Number(attribute(tag, "tint") ?? 0) }, theme);
    });

    const rules = [...sheetXml.matchAll(/<conditionalFormatting[^>]*>[\s\S]*?<\/conditionalFormatting>/g)].flatMap(([block]) => {
        const ranges = (attribute(block, "sqref") ?? "").split(" ").flatMap(text => parseRange(text) ?? []);
        if (!ranges.length) return [];
        // Относительные ссылки в формуле записаны для левой верхней ячейки
        const top = Math.min(...ranges.map(range => range.top));
        const left = Math.min(...ranges.map(range => range.left));

        const operand = (text: string) => {
            const value = text.trim();
            if (/^-?\d+(\.\d+)?$/.test(value)) return () => Number(value);
            if (/^"[^"]*"$/.test(value)) return () => value.slice(1, -1);
            const [, fixedColumn, column, fixedRow, row] = /^(\$?)([A-Z]{1,3})(\$?)(\d+)$/.exec(value) ?? [];
            if (!column) return null;
            return (r: number, c: number) => valueAt(Number(row) - 1 + (fixedRow ? 0 : r - top), columnIndex(column) + (fixedColumn ? 0 : c - left));
        };
        const test = (a: string, operator: string, b: string) => {
            const [first, second] = [operand(a), operand(b)];
            return first && second && TESTS[operator] ? (r: number, c: number) => TESTS[operator](compare(first(r, c), second(r, c))) : null;
        };

        return [...block.matchAll(/<cfRule[^>]*>[\s\S]*?<\/cfRule>/g)].flatMap(([rule]) => {
            const fill = fills[Number(attribute(rule, "dxfId") ?? -1)];
            const formulas = [...rule.matchAll(/<formula>([\s\S]*?)<\/formula>/g)].map(([, formula]) => decode(formula));
            if (!fill || !formulas.length) return [];
            const operator = attribute(rule, "operator") ?? "";
            const cell = `${columnLetters(left)}${top + 1}`;
            let matches: ((row: number, column: number) => boolean) | null = null;
            if (attribute(rule, "type") === "expression") {
                const [, a, sign, b] = /^([^<>=]+)(<=|>=|<>|<|>|=)([^<>=]+)$/.exec(formulas[0]) ?? [];
                matches = a ? test(a, sign, b) : null;
            }
            else if (attribute(rule, "type") === "cellIs" && operator === "between" && formulas.length > 1) {
                const [from, to] = [test(cell, ">=", formulas[0]), test(cell, "<=", formulas[1])];
                matches = from && to && ((r, c) => from(r, c) && to(r, c));
            }
            else if (attribute(rule, "type") === "cellIs") matches = test(cell, OPERATORS[operator] ?? "", formulas[0]);
            return matches ? [{ ranges, fill, matches, priority: Number(attribute(rule, "priority") ?? 0) }] : [];
        });
    }).sort((a, b) => a.priority - b.priority);

    return (row: number, column: number): Fill | null => rules.find(({ ranges, matches }) =>
        ranges.some(range => row >= range.top && row <= range.bottom && column >= range.left && column <= range.right) && matches(row, column))?.fill ?? null;
}

/** Буквы столбца в Excel: 0 → A, 26 → AA. */
export function columnLetters(index: number): string {
    return (index >= 26 ? columnLetters(Math.floor(index / 26) - 1) : "") + String.fromCharCode(65 + index % 26);
}

/** Тёмный или белый текст: какой на этом цвете читается лучше. */
export function textOnFill(fill: string) {
    const [r, g, b] = [1, 3, 5].map((index) => {
        const channel = parseInt(fill.slice(index, index + 2), 16) / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? "#1d1d1f" : "#ffffff";
}
