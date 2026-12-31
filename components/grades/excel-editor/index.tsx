"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { FlaskConical, X } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { Section } from "@/components/ui/layout/section";
import { ConfirmDialog } from "@/components/ui/overlay/confirm-dialog";
import { useI18n } from "@/i18n/client";
import { EditorLoading } from "./editor-loading";
import styles from "./excel-editor.module.css";

// Библиотека весит несколько мегабайт: она загружается, только когда редактор открыли
const Workbook = dynamic(() => import("./workbook").then(module => module.Workbook), { ssr: false, loading: () => <EditorLoading /> });

export type OpenedFile = { name: string; data: ArrayBuffer };

type Props = { initial: OpenedFile; onClose: () => void };

/** Пробный редактор файла целиком, как в Excel. Работает с копией: таблицу и оценки на сайте не меняет. */
export function ExcelEditor({ initial, onClose }: Props) {
    const { t } = useI18n();
    const [file, setFile] = useState(initial);
    const [changed, setChanged] = useState(false);
    /** Что сделать, если пользователь согласится потерять правки. */
    const [leaving, setLeaving] = useState<(() => void) | null>(null);
    const leave = (action: () => void) => changed ? setLeaving(() => action) : action();

    return (
        <Section
            id="excel-editor"
            title={t("home.table.editor.title")}
            action={(
                <Button variant="secondary" size="sm" onClick={() => leave(onClose)}>
                    <X size={16} aria-hidden />
                    {t("home.table.editor.close")}
                </Button>
            )}
        >
            <p className={styles.note}>
                <FlaskConical size={16} aria-hidden />
                <span>{t("home.table.editor.note")}</span>
            </p>
            <Workbook
                file={file}
                onChanged={setChanged}
                onOpen={next => leave(() => setFile(next))}
            />
            <ConfirmDialog
                danger
                open={leaving !== null}
                onClose={() => setLeaving(null)}
                icon={X}
                label={t("home.table.editor.discard")}
                title={t("home.table.editor.discardTitle")}
                description={t("home.table.editor.discardText")}
                error=""
                action={async () => leaving?.()}
            />
        </Section>
    );
}
