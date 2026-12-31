"use client";

import { useEffect, useLayoutEffect, useRef, type CSSProperties } from "react";
import type { FormulaPart } from "@/utils/grades/formula";
import { pickHue } from "@/utils/grades/cell-colors";
import styles from "./formula-text.module.css";

/**
 * Формула с цветными ссылками. Поле ввода не умеет красить часть текста, поэтому те же буквы лежат поверх него,
 * а его собственные прозрачны. Стоит в разметке сразу после поля и сдвигается вместе с его текстом.
 */
export function FormulaText({ parts, className }: { parts: FormulaPart[] | null; className: string }) {
    const text = useRef<HTMLSpanElement>(null);
    const sync = () => {
        const field = text.current?.parentElement?.previousElementSibling;
        if (field && text.current) text.current.style.translate = `${-field.scrollLeft}px`;
    };
    useLayoutEffect(sync);
    const shown = parts !== null;
    useEffect(() => {
        const field = text.current?.parentElement?.previousElementSibling;
        if (!shown || !field) return;
        // Длинный текст прокручивают и клавишами, и выделением мышью
        field.addEventListener("scroll", sync, { passive: true });
        document.addEventListener("selectionchange", sync);
        return () => {
            field.removeEventListener("scroll", sync);
            document.removeEventListener("selectionchange", sync);
        };
    }, [shown]);

    return parts && (
        <span className={`${styles.text} ${className}`} data-formula aria-hidden>
            <span ref={text}>
                {parts.map(({ text, column }, index) => column === null
                    ? text
                    : <span key={index} className={styles.ref} style={{ "--pick-hue": pickHue(column) } as CSSProperties}>{text}</span>)}
            </span>
        </span>
    );
}
