"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import type { Grades } from "@/components/grades/use-grades";
import { ConfirmDialog } from "@/components/ui/overlay/confirm-dialog";
import { Dialog } from "@/components/ui/overlay/dialog";
import { useI18n } from "@/i18n/client";
import { deleteGradeTable } from "@/lib/actions/grade-tables";
import type { GradedRun } from "@/types/grade";
import type { GradeTable as Table } from "@/types/grade-table";
import { ImportTable, type TableStudent } from "./import-table";
import { TableEditor } from "./table-editor";

type Props = {
    table: Table | null;
    /** Название экзамена: им называется файл при экспорте. */
    name: string;
    /** Таблица из одних студентов: видна, пока файл не загружен. */
    roster: Table;
    students: TableStudent[];
    run: GradedRun;
    /** Оценки общие со списком студентов: изменённая там сразу видна здесь. */
    grades: Grades;
};

/** Ведомость проведения: студенты, столбцы из файла и свои, оценка за экзамен и общий балл. */
export function GradeTable({ table: loaded, name, roster, students, run: { runId }, grades }: Props) {
    const { t } = useI18n();
    const [table, setTable] = useState(loaded ?? roster);
    const [replacing, setReplacing] = useState(false);
    const [deleting, setDeleting] = useState(false);
    // Живёт здесь, а не в таблице: она создаётся заново вместе с новым набором столбцов
    const [listOpen, setListOpen] = useState(false);

    const accept = (next: Table) => {
        setTable(next);
        setReplacing(false);
    };

    return (
        <>
            <TableEditor
                key={table.version}
                name={name}
                runId={runId}
                initial={table}
                students={students}
                grades={grades}
                listOpen={listOpen}
                onListToggle={() => setListOpen(!listOpen)}
                onChange={setTable}
                onReplace={() => setReplacing(true)}
                onDelete={() => setDeleting(true)}
            />
            <Dialog wide open={replacing} onClose={() => setReplacing(false)} title={t(table.sheet ? "home.table.replace" : "home.table.import")} description={table.sheet ? t("home.table.replaceText") : undefined}>
                {replacing && <ImportTable runId={runId} students={students} onSaved={accept} />}
            </Dialog>
            <ConfirmDialog
                danger
                open={deleting}
                onClose={() => setDeleting(false)}
                icon={Trash2}
                label={t("home.table.delete")}
                title={t("home.table.deleteTitle")}
                description={t("home.table.deleteText")}
                error={t("home.table.errors.delete")}
                action={async () => {
                    await deleteGradeTable(runId, table.version);
                    setDeleting(false);
                    setTable(roster);
                }}
            />
        </>
    );
}
