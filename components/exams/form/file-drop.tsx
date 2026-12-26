"use client";

import { FileSpreadsheet, Upload } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { useI18n } from "@/i18n/client";
import styles from "./file-drop.module.css";

type Props = {
    /** Файл сейчас держат над формой. */
    dragging: boolean;
    reading: boolean;
    disabled: boolean;
    onPick: () => void;
};

/** Большое поле для таблицы, пока список студентов пуст. Сам файл принимает вся форма. */
export function FileDrop({ dragging, reading, disabled, onPick }: Props) {
    const { t } = useI18n();
    const Icon = reading ? FileSpreadsheet : Upload;

    return (
        <Button unstyled className={styles.drop} data-dragging={dragging || undefined} disabled={disabled || reading} onClick={onPick}>
            <Icon className={styles.icon} strokeWidth={1.5} aria-hidden />
            <span className={styles.title} aria-live="polite">
                {t(reading ? "home.examReading" : dragging ? "home.examDropRelease" : "home.examDrop")}
            </span>
            <span className={styles.hint}>{t("home.examDropHint")}</span>
            <span className={styles.columns}>{t("home.examStudentsHint")}</span>
        </Button>
    );
}
