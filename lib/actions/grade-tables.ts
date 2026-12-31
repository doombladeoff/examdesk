"use server";

import { randomUUID } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { assertAdmin } from "@/lib/auth/guards";
import { findExamRun } from "@/lib/exams/exam-runs";
import { adminDb } from "@/lib/firebase/admin-db";
import { TABLES_COLLECTION, getRosterTable, toTable } from "@/lib/grades/grade-tables";
import type { CellColor, ColumnPlace, GradeTable, TableCell, TableRow, TableSheet, TableWeights } from "@/types/grade-table";
import { applyColors, carryColors, isCellColor, isCellKey } from "@/utils/grades/cell-colors";
import { applyWidths, carryWidths, isColumnWidth, isWidthPlace } from "@/utils/grades/column-widths";
import { isFormula } from "@/utils/grades/formula";
import { MAX_COLUMN_NAME, MAX_FORMULA, MAX_TABLE_COLUMNS, MAX_TABLE_ROWS, MAX_TABLE_TEXT, initialWeights } from "@/utils/grades/grade-table";
import { ROSTER_VERSION, addColumn, carryColumns, carryNames, carryOrder, defaultOrder, isFreeName, isOrder, isTableColumn, removeColumn, renameColumn } from "@/utils/grades/table-columns";
import { MAX_EMAIL, isExamId, normalizeEmail } from "@/utils/validation/exam-validation";

/** Документ Firestore не больше 1 МБ: оставляем запас на служебные поля. */
const MAX_TABLE_BYTES = 700_000;

const isText = (value: unknown): value is string => typeof value === "string" && value.length <= MAX_TABLE_TEXT;
const isCellText = (value: string) => typeof value === "string" && value.length <= (isFormula(value) ? MAX_FORMULA : MAX_TABLE_TEXT);
const isCell = (value: unknown): value is TableCell => value === null || isText(value) || (typeof value === "number" && Number.isFinite(value));

function validateEmail(value: unknown) {
    if (value === null) return null;
    const email = normalizeEmail(value);
    if (!email.includes("@") || email.length > MAX_EMAIL) throw new Error("Invalid email");
    return email;
}

function validateSheet(value: TableSheet): TableSheet {
    const { sheet, columns, rows, colors } = value ?? {};
    const valid = isText(sheet)
        && Array.isArray(columns) && columns.length <= MAX_TABLE_COLUMNS && columns.every(isText)
        && Array.isArray(rows) && rows.length > 0 && rows.length <= MAX_TABLE_ROWS
        && rows.every(row => isText(row?.name) && Array.isArray(row.cells) && row.cells.length === columns.length && row.cells.every(isCell) && [row.total, row.exam].every(cell => cell === undefined || isCell(cell)));
    if (!valid) throw new Error("Invalid table");
    const clean = rows.map(({ name, email, cells, total, exam }): TableRow => ({
        name,
        email: validateEmail(email),
        cells,
        ...total !== undefined && { total },
        ...exam !== undefined && { exam },
    }));
    const emails = clean.flatMap(row => row.email ?? []);
    if (new Set(emails).size !== emails.length) throw new Error("Student is repeated");
    const table = { sheet, columns, rows: clean, colors };
    if (!colors || typeof colors !== "object" || !Object.entries(colors).every(([key, color]) => isCellKey(key, table) && isCellColor(color))) throw new Error("Invalid colors");
    if (Buffer.byteLength(JSON.stringify(table)) > MAX_TABLE_BYTES) throw new Error("Table is too large");
    return table;
}

/** Коэффициенты для нового файла. Если до него были только студенты, расчёт начинается как для первого файла. */
function chooseWeights(next: TableSheet, previous?: GradeTable): TableWeights {
    const kept = initialWeights(next, previous);
    if (!previous || previous.columns.length > previous.added) return kept;
    const first = initialWeights(next);
    return {
        columns: kept.columns.map((weight, index) => weight ?? first.columns[index]),
        exam: kept.exam === 1 ? first.exam : kept.exam,
    };
}

/** Сохраняет ведомость вместо прежней. Свои столбцы, порядок, а также коэффициенты и цвета столбцов с теми же названиями остаются. */
export async function saveGradeTable(runId: string, value: TableSheet): Promise<GradeTable> {
    const admin = await assertAdmin();
    if (!isExamId(runId)) throw new Error("Invalid request");
    const sheet = validateSheet(value);
    if (!await findExamRun(runId)) throw new Error("Run not found");
    const db = adminDb();
    const ref = db.collection(TABLES_COLLECTION).doc(runId);
    return db.runTransaction(async (tx) => {
        const data = (await tx.get(ref)).data();
        const current = data && toTable(data);
        // Столбцы узнаются по названиям из файла, а не по тем, что дали им на сайте
        const previous = current && { ...current, columns: current.source };
        const next = previous ? carryColumns(previous, sheet) : { ...sheet, added: 0 };
        const table: GradeTable = {
            ...next,
            columns: current ? carryNames(current, next.columns) : next.columns,
            source: next.columns,
            labels: current?.labels ?? {},
            widths: previous ? carryWidths(previous, next.columns) : {},
            weights: chooseWeights(next, previous),
            order: previous ? carryOrder(previous, next.columns) : defaultOrder(next.columns.length),
            colors: previous ? carryColors(previous, next) : next.colors,
            version: randomUUID(),
        };
        if (next.columns.length > MAX_TABLE_COLUMNS) throw new Error("Too many columns");
        tx.set(ref, { ...table, runId, savedAt: FieldValue.serverTimestamp(), savedBy: { uid: admin.uid, name: admin.name ?? "", email: admin.email ?? "" } });
        return table;
    });
}

/** Меняет ведомость, если это всё ещё тот файл, который видит преподаватель. Таблица без файла создаётся первой правкой. */
async function updateTable(runId: string, version: string, change: (table: GradeTable) => Partial<GradeTable>): Promise<GradeTable> {
    const admin = await assertAdmin();
    if (!isExamId(runId) || typeof version !== "string") throw new Error("Invalid request");
    const db = adminDb();
    const ref = db.collection(TABLES_COLLECTION).doc(runId);
    return db.runTransaction(async (tx) => {
        const data = (await tx.get(ref)).data();
        const table = data ? toTable(data) : version.startsWith(ROSTER_VERSION) ? await getRosterTable(runId) : null;
        if (!table || table.version !== version) throw new Error("Table was replaced");
        const changes = change(table);
        if (data) tx.update(ref, changes);
        else tx.set(ref, { ...table, ...changes, runId, savedAt: FieldValue.serverTimestamp(), savedBy: { uid: admin.uid, name: admin.name ?? "", email: admin.email ?? "" } });
        return { ...table, ...changes };
    });
}

/** Удаляет ведомость вместе с коэффициентами. Оценки за экзамен хранятся отдельно и остаются. */
export async function deleteGradeTable(runId: string, version: string) {
    await assertAdmin();
    if (!isExamId(runId) || typeof version !== "string") throw new Error("Invalid request");
    const db = adminDb();
    const ref = db.collection(TABLES_COLLECTION).doc(runId);
    await db.runTransaction(async (tx) => {
        const data = (await tx.get(ref)).data();
        // Тем временем могли загрузить другой файл: его удалять не просили
        if (data && data.version !== version) throw new Error("Table was replaced");
        tx.delete(ref);
    });
}

function validateColumnName(value: unknown, table: GradeTable, except?: number) {
    const name = typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
    if (!name || name.length > MAX_COLUMN_NAME || !isFreeName(table.columns, name, except)) throw new Error("Invalid column name");
    return name;
}

/**
 * Добавляет пустой столбец. Номера столбцов меняются, поэтому меняется и version:
 * окно с прежним набором столбцов не запишет значение в чужой.
 */
export async function addTableColumn(runId: string, version: string, name: string) {
    return updateTable(runId, version, (table) => {
        if (table.columns.length >= MAX_TABLE_COLUMNS) throw new Error("Too many columns");
        return { ...addColumn(table, validateColumnName(name, table)), version: randomUUID() };
    });
}

/** Переименовывает любой столбец, в том числе из файла. Номера столбцов прежние, поэтому version не меняется. */
export async function renameTableColumn(runId: string, version: string, place: ColumnPlace, name: string) {
    return updateTable(runId, version, (table) => {
        if (!table.order.includes(place)) throw new Error("Invalid column");
        return renameColumn(table, place, validateColumnName(name, table, typeof place === "number" ? place : undefined));
    });
}

/** Удаляет столбец вместе со значениями. Столбец из файла вернётся, если загрузить файл снова. */
export async function deleteTableColumn(runId: string, version: string, column: number) {
    return updateTable(runId, version, (table) => {
        if (!isTableColumn(table, column)) throw new Error("Invalid column");
        return { ...removeColumn(table, column), version: randomUUID() };
    });
}

/**
 * Записывает значения в ячейки, общий балл и имена студентов. Ключ: cellKey, null очищает ячейку, формула начинается с «=».
 * Имя пустым не бывает. order: новый порядок столбцов. Он приходит вместе с ячейками, потому что от него
 * зависят диапазоны в формулах: порознь формула успела бы посчитать чужие столбцы.
 */
export async function setTableCells(runId: string, version: string, changes: Record<string, string | null>, order?: ColumnPlace[]) {
    await updateTable(runId, version, (table) => {
        const entries = Object.entries(changes ?? {});
        if (order !== undefined && !isOrder(order, table.columns.length)) throw new Error("Invalid order");
        const valid = (entries.length > 0 || order !== undefined) && entries.every(([key, value]) =>
            isCellKey(key, table) && !key.endsWith(":exam") && (key.endsWith(":name") ? isText(value) && value.trim() : value === null || isCellText(value)));
        if (!valid) throw new Error("Invalid cells");
        const written = (key: string) => changes[key] === undefined ? undefined : changes[key]?.trim() || null;
        const rows = table.rows.map((row, r) => {
            const total = written(`${r}:total`);
            return {
                ...row,
                name: written(`${r}:name`) || row.name,
                cells: row.cells.map((cell, c) => written(`${r}:${c}`) ?? (changes[`${r}:${c}`] === undefined ? cell : null)),
                ...total !== undefined && { total },
            };
        });
        if (Buffer.byteLength(JSON.stringify(rows)) > MAX_TABLE_BYTES) throw new Error("Table is too large");
        return { rows, order: order ?? table.order };
    });
}

/** Красит ячейки. null убирает цвет. */
export async function setCellColors(runId: string, version: string, changes: Record<string, CellColor | null>) {
    await updateTable(runId, version, (table) => {
        const entries = Object.entries(changes ?? {});
        if (!entries.length || !entries.every(([key, color]) => isCellKey(key, table) && (color === null || isCellColor(color)))) {
            throw new Error("Invalid colors");
        }
        return { colors: applyColors(table.colors, changes) };
    });
}

/** Задаёт ширину столбцов. null возвращает ширину по содержимому. */
export async function setColumnWidths(runId: string, version: string, changes: Record<string, number | null>) {
    await updateTable(runId, version, (table) => {
        const entries = Object.entries(changes ?? {});
        if (!entries.length || !entries.every(([key, width]) => isWidthPlace(key, table) && (width === null || isColumnWidth(width)))) {
            throw new Error("Invalid widths");
        }
        return { widths: applyWidths(table.widths, changes) };
    });
}

/** Указывает, какому студенту принадлежит строка. */
export async function linkTableStudent(runId: string, version: string, row: number, address: string) {
    const email = validateEmail(address);
    await updateTable(runId, version, ({ rows }) => {
        if (!Number.isInteger(row) || !rows[row]) throw new Error("Invalid row");
        if (rows.some((item, index) => index !== row && item.email === email)) throw new Error("Student is repeated");
        return { rows: rows.map((item, index) => index === row ? { ...item, email } : item) };
    });
}
