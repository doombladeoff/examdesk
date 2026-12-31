"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { useI18n } from "@/i18n/client";
import { downloadTable } from "@/utils/grades/download-table";
import { exportTable, type ExportedTable } from "@/utils/grades/export-table";

type Props = {
    /** Имя файла без расширения. */
    name: string;
    table: () => ExportedTable;
    onError: (failed: boolean) => void;
};

/** Скачивает таблицу файлом .xlsx. Файл собирается в браузере и никуда не отправляется. */
export function ExportButton({ name, table, onError }: Props) {
    const { t } = useI18n();
    const [busy, setBusy] = useState(false);
    const download = async () => {
        setBusy(true);
        try {
            downloadTable(name, await exportTable(table()));
            onError(false);
        }
        catch { onError(true); }
        finally { setBusy(false); }
    };
    return (
        <Button variant="secondary" size="sm" disabled={busy} onClick={download}>
            <Download size={16} aria-hidden />
            {t("home.table.export")}
        </Button>
    );
}
