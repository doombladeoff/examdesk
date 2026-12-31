import type { ColumnPlace } from "@/types/grade-table";
import { pasteCells, toClipboard } from "@/utils/grades/clipboard";
import { closeBrackets, isFormula, toStored, type CellRef } from "@/utils/grades/formula";
import { MAX_TABLE_TEXT } from "@/utils/grades/grade-table";

type Options = {
    order: readonly ColumnPlace[];
    rowCount: number;
    /** Что ячейка показывает: формула копируется результатом. */
    textOf: (cell: CellRef) => string;
    /** Ключ: cellKey. */
    onPaste: (values: Record<string, string | null>) => void;
    /** Браузер мог не дать доступ к буферу обмена. */
    onError: (failed: boolean) => void;
};

/** Копирование и вставка ячеек через буфер обмена. Формат тот же, что у Excel. */
export function useTableClipboard({ order, rowCount, textOf, onPaste, onError }: Options) {
    const attempt = async (action: () => Promise<void>) => {
        try {
            await action();
            onError(false);
        }
        catch { onError(true); }
    };

    return {
        copy: (cells: CellRef[]) => attempt(() => navigator.clipboard.writeText(toClipboard(cells, order, textOf))),
        paste: (cells: CellRef[]) => attempt(async () => {
            const values = Object.entries(pasteCells(await navigator.clipboard.readText(), cells, order, rowCount));
            if (!values.length) return;
            onPaste(Object.fromEntries(values.map(([key, value]) => {
                const text = value?.slice(0, MAX_TABLE_TEXT) ?? null;
                return [key, text !== null && isFormula(text) && !key.endsWith(":name") ? toStored(closeBrackets(text), order) : text];
            })));
        }),
    };
}
