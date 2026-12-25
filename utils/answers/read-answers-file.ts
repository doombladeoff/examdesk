import type { Answer } from "@/types/answer";
import { parseAnswerRows } from "./answers";
import { MAX_EXAM_STUDENTS } from "@/utils/validation/exam-validation";

/** Читает студентов из файла Excel. Библиотека (около 400 КБ) загружается только здесь. */
export async function readAnswersFile(file: File): Promise<Answer[]> {
    if (!/\.xlsx?$/i.test(file.name)) throw new Error("Not an Excel file");
    const [xlsx, buffer] = await Promise.all([import("xlsx"), file.arrayBuffer()]);
    const book = xlsx.read(buffer, { type: "array" });
    const sheet = book.Sheets[book.SheetNames[0]];
    const rows = parseAnswerRows(xlsx.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" }));
    if (!rows.length || rows.length > MAX_EXAM_STUDENTS) throw new Error("Unexpected number of rows");
    return rows;
}
