import "server-only";
import { createHash } from "node:crypto";
import type { DocumentData } from "firebase-admin/firestore";
import { getRunReport } from "@/lib/exams/run-report";
import { adminDb } from "@/lib/firebase/admin-db";
import type { GradeTable } from "@/types/grade-table";
import { MAX_TABLE_ROWS, MAX_TABLE_TEXT } from "@/utils/grades/grade-table";
import { ROSTER_VERSION, defaultOrder } from "@/utils/grades/table-columns";

/** Загруженные ведомости: одна на проведение. Удаляются вместе с записью о нём, оценки остаются. */
export const TABLES_COLLECTION = "examGradeTables";

export const toTable = ({ sheet, columns, rows, weights, version, colors, added, order, source, labels, widths }: DocumentData) => ({ sheet, columns, rows, weights, version, colors: colors ?? {}, added: added ?? 0, order: order ?? defaultOrder(columns.length), source: source ?? columns, labels: labels ?? {}, widths: widths ?? {} }) as GradeTable;

/**
 * Таблица без файла: студенты проведения, оценка за экзамен и общий балл. В базу попадает
 * с первой правкой. version зависит от списка: по изменившемуся списку правка не запишется.
 */
export function rosterTable(students: readonly { name: string; email: string }[]): GradeTable {
    const rows = students.slice(0, MAX_TABLE_ROWS).map(({ name, email }) => ({ name: (name || email).slice(0, MAX_TABLE_TEXT), email: email || null, cells: [] }));
    const version = ROSTER_VERSION + createHash("sha256").update(JSON.stringify(rows)).digest("hex").slice(0, 32);
    return { sheet: "", columns: [], rows, colors: {}, version, weights: { columns: [], exam: 1 }, added: 0, order: defaultOrder(0), source: [], labels: {}, widths: {} };
}

export async function getRosterTable(runId: string) {
    const report = await getRunReport(runId);
    return report?.students ? rosterTable(report.students) : null;
}

export async function getGradeTable(runId: string): Promise<GradeTable | null> {
    const data = (await adminDb().collection(TABLES_COLLECTION).doc(runId).get()).data();
    return data ? toTable(data) : null;
}
