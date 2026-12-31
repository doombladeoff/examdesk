"use client";

import { useEffect, useRef, useState } from "react";
import { XlsxViewer, useXlsxViewerController, type XlsxViewerMessages } from "@extend-ai/react-xlsx";
import { Download, FolderOpen, Plus, Trash2 } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/actions/button";
import { FormError } from "@/components/ui/forms/form-error";
import { useI18n } from "@/i18n/client";
import { INTL_TAG } from "@/i18n/config";
import { downloadTable } from "@/utils/grades/download-table";
import type { OpenedFile } from ".";
import { EditorLoading } from "./editor-loading";
import { FormatToolbar } from "./format-toolbar";
import { FormulaLine } from "./formula-line";
import styles from "./excel-editor.module.css";

/** Подписи меню библиотеки. Украинского и русского в ней нет, остальное остаётся на английском. */
const MENU = [
    "cut",
    "copy",
    "paste",
    "editCell",
    "clearContents",
    "undo",
    "redo",
    "mergeAndCenter",
    "mergeAcross",
    "mergeCells",
    "unmergeCells",
    "rowHeight",
    "columnWidth",
    "pixels",
    "cancel",
    "ok",
    "hide",
    "unhide",
    "selectRow",
    "selectColumn",
    "selectAll",
    "nothingToPaste",
    "actionFailed",
] as const satisfies readonly (keyof XlsxViewerMessages)[];

type Props = {
    file: OpenedFile;
    onOpen: (file: OpenedFile) => void;
    /** Есть ли правки, которых нет в скачанном файле. */
    onChanged: (changed: boolean) => void;
};

/** Книга Excel с правкой ячеек. Файл не покидает браузер. */
export function Workbook({ file, onOpen, onChanged }: Props) {
    const { t, locale } = useI18n();
    const { resolvedTheme } = useTheme();
    const input = useRef<HTMLInputElement>(null);
    const [failed, setFailed] = useState<"open" | "export" | null>(null);
    const [busy, setBusy] = useState(false);
    /** Какая правка попала в скачанный файл. */
    const [downloaded, setDownloaded] = useState<number | null>(null);
    const controller = useXlsxViewerController({
        file: file.data,
        fileName: `${file.name}.xlsx`,
        locale: INTL_TAG[locale],
        messages: Object.fromEntries(MENU.map(key => [key, t(`home.table.editor.menu.${key}`)])),
    });
    const { canUndo, canExport, isLoading, revision } = controller;
    const changed = canUndo && revision !== downloaded;

    useEffect(() => onChanged(changed), [changed, onChanged]);
    useEffect(() => {
        if (!changed) return;
        const warn = (event: BeforeUnloadEvent) => event.preventDefault();
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [changed]);

    const open = async (picked: File) => {
        try {
            const data = await picked.arrayBuffer();
            setFailed(null);
            onOpen({ name: picked.name.replace(/\.[^.]+$/, ""), data });
        }
        catch { setFailed("open"); }
    };
    const download = async () => {
        setBusy(true);
        try {
            const bytes = await controller.getXlsxBytes();
            if (!bytes) throw new Error("No workbook");
            downloadTable(file.name, new Blob([Uint8Array.from(bytes)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
            setDownloaded(revision);
            setFailed(null);
        }
        catch { setFailed("export"); }
        finally { setBusy(false); }
    };

    return (
        <>
            <FormError>{failed && t(`home.table.editor.errors.${failed}`)}</FormError>
            <div className={styles.workbook}>
                <div className={styles.toolbar}>
                    <input
                        ref={input}
                        type="file"
                        accept=".xlsx,.xls"
                        hidden
                        onChange={(event) => {
                            if (event.target.files?.[0]) void open(event.target.files[0]);
                            event.target.value = "";
                        }}
                    />
                    <Button variant="secondary" size="sm" onClick={() => input.current?.click()}>
                        <FolderOpen size={16} aria-hidden />
                        {t("home.table.editor.open")}
                    </Button>
                    <Button variant="secondary" size="sm" disabled={busy || isLoading || !canExport} onClick={download}>
                        <Download size={16} aria-hidden />
                        {t("home.table.editor.download")}
                    </Button>
                </div>
                <FormatToolbar controller={controller} />
                <FormulaLine controller={controller} />
                <XlsxViewer
                    controller={controller}
                    height="36rem"
                    isDark={resolvedTheme === "dark"}
                    rounded={false}
                    showDefaultToolbar={false}
                    loadingState={<EditorLoading />}
                    errorState={<div className={styles.state} role="alert">{t("home.table.editor.errors.open")}</div>}
                />
                <div className={styles.sheets} role="group" aria-label={t("home.table.editor.sheets")}>
                    {controller.tabs.map((tab, index) => (tab.visibility ?? "visible") === "visible" && (
                        <Button
                            key={tab.id}
                            unstyled
                            className={styles.sheet}
                            aria-pressed={index === controller.activeTabIndex}
                            onClick={() => controller.setActiveTabIndex(index)}
                        >
                            {tab.name}
                        </Button>
                    ))}
                    <Button unstyled className={styles.tool} aria-label={t("home.table.editor.tools.addSheet")} title={t("home.table.editor.tools.addSheet")} disabled={isLoading || controller.readOnly} onClick={() => controller.addSheet()}>
                        <Plus size={18} aria-hidden />
                    </Button>
                    <Button unstyled className={styles.tool} aria-label={t("home.table.editor.tools.removeSheet")} title={t("home.table.editor.tools.removeSheet")} disabled={controller.sheets.length < 2 || controller.readOnly} onClick={controller.removeActiveSheet}>
                        <Trash2 size={18} aria-hidden />
                    </Button>
                </div>
            </div>
        </>
    );
}
