"use client";

import { setCellColors, setColumnWidths, setTableCells } from "@/lib/actions/grade-tables";
import type { CellColor, ColumnPlace } from "@/types/grade-table";
import type { SaveState } from "@/utils/saving/save-queue";
import { useDelayedSave } from "./use-delayed-save";

type Cells = { cells: Record<string, string | null>; order?: ColumnPlace[] };

const join = <T>(older: Record<string, T>, newer: Record<string, T>) => ({ ...older, ...newer });
/** Что показать, когда части таблицы сохраняются порознь: сначала то, что важнее. */
const PRIORITY: SaveState[] = ["failed", "saving", "waiting", "saved", "idle"];

/** Сохранение таблицы: значения с порядком столбцов, цвета и ширина. */
export function useTableSaving(runId: string, version: string) {
    const cells = useDelayedSave<Cells>(
        changes => setTableCells(runId, version, changes.cells, changes.order),
        (older, newer) => ({ cells: join(older.cells, newer.cells), order: newer.order ?? older.order }),
    );
    const colors = useDelayedSave<Record<string, CellColor | null>>(changes => setCellColors(runId, version, changes), join);
    const widths = useDelayedSave<Record<string, number | null>>(changes => setColumnWidths(runId, version, changes), join);
    const states = [cells.state, colors.state, widths.state];

    return {
        state: PRIORITY.find(state => states.includes(state))!,
        saveCells: cells.add,
        saveColors: colors.add,
        saveWidths: widths.add,
        /** false: сохранилось не всё. */
        flush: async () => (await Promise.all([cells.flush(), colors.flush(), widths.flush()])).every(Boolean),
    };
}
