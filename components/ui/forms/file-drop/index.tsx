"use client";

import { FileSpreadsheet, Upload } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import styles from "./file-drop.module.css";

type Props = {
    title: string;
    hint: string;
    /** Что должно быть в файле. */
    note: string;
    /** Файл сейчас держат над страницей. */
    dragging: boolean;
    reading: boolean;
    disabled?: boolean;
    /** Ниже, для окна. */
    compact?: boolean;
    onPick: () => void;
};

/** Большое поле для файла. Нажатие открывает выбор, а перетаскивание принимает родитель. */
export function FileDrop({ title, hint, note, dragging, reading, disabled = false, compact = false, onPick }: Props) {
    const Icon = reading ? FileSpreadsheet : Upload;

    return (
        <Button
            unstyled
            className={styles.drop}
            data-dragging={dragging || undefined}
            data-compact={compact || undefined}
            disabled={disabled || reading}
            onClick={onPick}
        >
            <Icon className={styles.icon} strokeWidth={1.5} aria-hidden />
            <span className={styles.title} aria-live="polite">{title}</span>
            <span className={styles.hint}>{hint}</span>
            <span className={styles.columns}>{note}</span>
        </Button>
    );
}
