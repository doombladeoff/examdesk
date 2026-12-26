import type { Answer } from "@/types/answer";
import { parseAnswerRows } from "./answers";
import { MAX_EXAM_STUDENTS } from "@/utils/validation/exam-validation";

/** Moodle пишет апостроф как &#039;, а библиотека таких кодов не понимает. Знаки разметки (& < >) не трогаем. */
function decodeNumericEntities(html: string) {
    return html.replace(/&#(x[\da-f]{1,6}|\d{1,7});/gi, (entity, value: string) => {
        const code = /^x/i.test(value) ? parseInt(value.slice(1), 16) : Number(value);
        return [38, 60, 62].includes(code) || code > 0x10ffff ? entity : String.fromCodePoint(code);
    });
}

/** Читает студентов из таблицы Excel или из HTML-страницы участников курса Moodle. Библиотека (около 400 КБ) загружается только здесь. */
export async function readAnswersFile(file: File): Promise<Answer[]> {
    const html = /\.html?$/i.test(file.name);
    if (!html && !/\.xlsx?$/i.test(file.name)) throw new Error("Not a spreadsheet");
    const [xlsx, data] = await Promise.all([import("xlsx"), html ? file.text().then(decodeNumericEntities) : file.arrayBuffer()]);
    // raw: в HTML всё текст, иначе группа «26-1» превратилась бы в дату
    const book = html ? xlsx.read(data, { type: "string", raw: true }) : xlsx.read(data, { type: "array" });
    const sheet = book.Sheets[book.SheetNames[0]];
    const rows = parseAnswerRows(xlsx.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" }));
    if (!rows.length || rows.length > MAX_EXAM_STUDENTS) throw new Error("Unexpected number of rows");
    return rows;
}
