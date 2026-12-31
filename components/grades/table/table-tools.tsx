import { Check, CircleAlert, Plus, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { useI18n } from "@/i18n/client";
import type { ExportedTable } from "@/utils/grades/export-table";
import type { SaveState } from "@/utils/saving/save-queue";
import { ExportButton } from "./export-button";
import styles from "./grade-table.module.css";

type Props = {
    state: SaveState;
    /** Имя файла при экспорте. */
    name: string;
    /** Таблица загружена из файла. */
    imported: boolean;
    table: () => ExportedTable;
    onExportError: (failed: boolean) => void;
    onAddColumn: () => void;
    onReplace: () => void;
    /** null: удалять ещё нечего. */
    onDelete: (() => void) | null;
};

/** Действия с таблицей и состояние её сохранения. */
export function TableTools({ state, name, imported, table, onExportError, onAddColumn, onReplace, onDelete }: Props) {
    const { t } = useI18n();
    return (
        <div className={styles.actions}>
            <SaveStatus state={state} />
            <Button variant="secondary" size="sm" onClick={onAddColumn}>
                <Plus size={16} aria-hidden />
                {t("home.table.addColumn")}
            </Button>
            <Button variant="secondary" size="sm" onClick={onReplace}>
                <Upload size={16} aria-hidden />
                {t(imported ? "home.table.replace" : "home.table.import")}
            </Button>
            <ExportButton name={name} table={table} onError={onExportError} />
            {onDelete && (
                <Button variant="danger-soft" size="sm" onClick={onDelete}>
                    <Trash2 size={16} aria-hidden />
                    {t("home.table.delete")}
                </Button>
            )}
        </div>
    );
}

/** Место под надпись занято всегда: кнопки рядом не сдвигаются. */
function SaveStatus({ state }: { state: SaveState }) {
    const { t } = useI18n();
    return (
        <span className={styles.saveStatus} role="status" data-failed={state === "failed" || undefined}>
            {(state === "waiting" || state === "saving") && t("home.table.saving.busy")}
            {state === "saved" && (
                <>
                    <Check size={16} aria-hidden />
                    {t("home.table.saving.saved")}
                </>
            )}
            {state === "failed" && (
                <>
                    <CircleAlert size={16} aria-hidden />
                    {t("home.table.saving.failed")}
                </>
            )}
        </span>
    );
}
