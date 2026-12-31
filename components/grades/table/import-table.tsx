"use client";

import { useEffect, useRef, useState } from "react";
import { FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { FileDrop } from "@/components/ui/forms/file-drop";
import { FormError } from "@/components/ui/forms/form-error";
import { useI18n } from "@/i18n/client";
import { saveGradeTable } from "@/lib/actions/grade-tables";
import type { GradeTable, TableSheet } from "@/types/grade-table";
import { matchStudents } from "@/utils/grades/grade-table";
import { readTableFile } from "@/utils/grades/read-table-file";
import styles from "./grade-table.module.css";

export type TableStudent = { name: string; email: string; group: string };

type Props = { runId: string; students: TableStudent[]; onSaved: (table: GradeTable) => void };

/** Поле для файла, затем выбор листа: рядом видно, сколько студентов экзамена в нём нашлось. */
export function ImportTable({ runId, students, onSaved }: Props) {
    const { t } = useI18n();
    const input = useRef<HTMLInputElement>(null);
    const [sheets, setSheets] = useState<TableSheet[] | null>(null);
    const [dragging, setDragging] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<"file" | "save" | null>(null);

    const readFile = async (file: File) => {
        setError(null);
        setBusy(true);
        try {
            setSheets((await readTableFile(file)).map(sheet => ({ ...sheet, rows: matchStudents(sheet.rows, students) })));
        }
        catch { setError("file"); }
        finally { setBusy(false); }
    };

    const save = async (sheet: TableSheet) => {
        setError(null);
        setBusy(true);
        try {
            onSaved(await saveGradeTable(runId, sheet));
        }
        catch {
            setError("save");
            setBusy(false);
        }
    };

    // Файл можно бросить в любое место: мимо поля браузер открыл бы его вместо сайта
    const drop = useRef(readFile);
    useEffect(() => {
        drop.current = readFile;
    });
    useEffect(() => {
        const hasFiles = (event: DragEvent) => event.dataTransfer?.types.includes("Files");
        const onOver = (event: DragEvent) => {
            if (!hasFiles(event)) return;
            event.preventDefault();
            setDragging(!busy);
        };
        const onLeave = (event: DragEvent) => {
            if (!event.relatedTarget) setDragging(false);
        };
        const onDrop = (event: DragEvent) => {
            if (!hasFiles(event)) return;
            event.preventDefault();
            setDragging(false);
            const file = event.dataTransfer?.files[0];
            if (file && !busy) void drop.current(file);
        };
        window.addEventListener("dragover", onOver);
        window.addEventListener("dragleave", onLeave);
        window.addEventListener("drop", onDrop);
        return () => {
            window.removeEventListener("dragover", onOver);
            window.removeEventListener("dragleave", onLeave);
            window.removeEventListener("drop", onDrop);
        };
    }, [busy]);

    return (
        <div className={styles.import}>
            <input
                ref={input}
                type="file"
                accept=".xlsx,.xls"
                hidden
                onChange={(event) => {
                    if (event.target.files?.[0]) void readFile(event.target.files[0]);
                    event.target.value = "";
                }}
            />
            {sheets
                ? (
                        <>
                            <p className={styles.hint}>{t("home.table.chooseSheet")}</p>
                            <ul className={styles.sheets}>
                                {sheets.map(sheet => (
                                    <li key={sheet.sheet}>
                                        <Button unstyled className={styles.sheet} disabled={busy} onClick={() => save(sheet)}>
                                            <FileSpreadsheet size={18} aria-hidden />
                                            <span className={styles.sheetName}>{sheet.sheet}</span>
                                            <span className={styles.found}>
                                                {t("home.table.found", { n: sheet.rows.filter(row => row.email).length, total: sheet.rows.length })}
                                            </span>
                                        </Button>
                                    </li>
                                ))}
                            </ul>
                            <Button variant="tertiary" className={styles.other} disabled={busy} onClick={() => input.current?.click()}>
                                {t("home.table.otherFile")}
                            </Button>
                        </>
                    )
                : (
                        <FileDrop
                            compact
                            title={t(busy ? "home.table.reading" : dragging ? "home.table.release" : "home.table.drop")}
                            hint={t("home.table.dropHint")}
                            note={t("home.table.dropNote")}
                            dragging={dragging}
                            reading={busy}
                            onPick={() => input.current?.click()}
                        />
                    )}
            <FormError>{error && t(`home.table.errors.${error}`)}</FormError>
        </div>
    );
}
