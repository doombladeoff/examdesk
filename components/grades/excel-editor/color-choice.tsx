"use client";

import { useState } from "react";
import { Button } from "@/components/ui/actions/button";
import { useI18n } from "@/i18n/client";
import styles from "./excel-editor.module.css";

const COLORS = [
    "#000000",
    "#7f7f7f",
    "#d9d9d9",
    "#ffffff",
    "#c00000",
    "#ff0000",
    "#ffc000",
    "#ffff00",
    "#92d050",
    "#00b050",
    "#00b0f0",
    "#0070c0",
    "#7030a0",
    "#ffc7c4",
    "#ffe2b6",
    "#fff3b6",
    "#c1f1cd",
    "#b5daff",
];

/** Готовые цвета и свой. null: убрать цвет. */
export function ColorChoice({ clear, onPick }: { clear: string; onPick: (color: string | null) => void }) {
    const { t } = useI18n();
    const [own, setOwn] = useState("#0a84ff");

    return (
        <>
            <div className={styles.swatches}>
                {COLORS.map(color => <Button key={color} unstyled className={styles.swatch} style={{ backgroundColor: color }} aria-label={color} title={color} onClick={() => onPick(color)}>{null}</Button>)}
            </div>
            <div className={styles.own}>
                <input type="color" value={own} aria-label={t("home.table.editor.tools.ownColor")} onChange={event => setOwn(event.target.value)} />
                <Button unstyled className={styles.item} onClick={() => onPick(own)}>{t("home.table.editor.tools.ownColor")}</Button>
            </div>
            <Button unstyled className={styles.item} onClick={() => onPick(null)}>{clear}</Button>
        </>
    );
}
